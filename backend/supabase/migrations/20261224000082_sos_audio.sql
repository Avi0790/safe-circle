-- SOS evidence: an optional 30-second audio recording attached to your own
-- SOS (Settings → Safety → "Record audio with SOS", off by default).
--
-- The phone records after the SOS is sent, uploads to a private bucket under
-- <you>/<file>, then attaches the file to your newest active SOS. The
-- recording is playable by exactly the people who can see that SOS (the
-- same rule as sos_events_select), and you can delete your own.

alter table public.sos_events add column if not exists audio_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'sos-audio',
  'sos-audio',
  false,
  5242880,
  array['audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/aac', 'audio/mpeg', 'audio/webm', 'audio/wav']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "sos_audio_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'sos-audio'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "sos_audio_select"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'sos-audio'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.sos_events e
        where e.audio_path = storage.objects.name
          and (public.shares_circle_with(e.user_id) or public.org_can_see_sos(e.user_id, e.created_at))
      )
    )
  );

create policy "sos_audio_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'sos-audio'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Clients can't update sos_events columns other than resolving (migration
-- ...000055), so attaching goes through here: only a file in your own
-- folder, only onto your own SOS that is still active.
create or replace function public.attach_sos_audio(p_path text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id bigint;
begin
  if auth.uid() is null or split_part(p_path, '/', 1) <> auth.uid()::text then
    raise exception 'That recording is not yours.';
  end if;
  select id into v_id
    from public.sos_events
   where user_id = auth.uid() and resolved_at is null
   order by created_at desc
   limit 1;
  if v_id is null then
    raise exception 'You have no active SOS to attach it to.';
  end if;
  update public.sos_events set audio_path = p_path where id = v_id;
  return v_id;
end;
$$;

revoke all on function public.attach_sos_audio(text) from public, anon;
grant execute on function public.attach_sos_audio(text) to authenticated;
