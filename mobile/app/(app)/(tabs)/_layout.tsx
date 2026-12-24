import { Tabs, router, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';
import type { ColorValue } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useAccount } from '@/contexts/AccountContext';
import { useCircles } from '@/contexts/CircleContext';
import { ChatReadProvider, useChatRead } from '@/contexts/ChatReadContext';
import { colors, useThemeVersion } from '@/lib/theme';
import { t } from '@/lib/i18n';
import { tap } from '@/lib/haptics';

function TabIcon({ name, color }: { name: IconName; color: ColorValue; focused: boolean }) {
  return <Icon name={name} size={24} color={color} />;
}

export default function TabsLayout() {
  useThemeVersion(); // redraw on a theme switch (lib/theme.ts)
  const { selectedCircleId } = useCircles();
  return (
    <ChatReadProvider circleId={selectedCircleId}>
      <TabsWithChatBadge />
    </ChatReadProvider>
  );
}

// Split from TabsLayout because the badge count comes from
// ChatReadProvider's context, which a component can only read from
// *inside* the provider, not the component establishing it.
function TabsWithChatBadge() {
  const { unreadCount } = useChatRead();
  const { accountType, hasActiveOrg, isLoading } = useAccount();
  const pathname = usePathname();
  const openedFirstTab = useRef(false);

  // Work-crew members open on the Work tab; everyone else on the map.
  // (expo-router 58 dropped the initialRouteName prop: the launch URL
  // picks the first screen, so switch once the account has loaded.)
  useEffect(() => {
    if (isLoading || openedFirstTab.current) return;
    openedFirstTab.current = true;
    if (accountType === 'industry' && hasActiveOrg && pathname === '/') router.navigate('/work');
  }, [isLoading, accountType, hasActiveOrg, pathname]);

  return (
    <Tabs
      screenListeners={{ tabPress: () => tap() }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('Map'),
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused} name="map" color={color} />,
        }}
      />
      <Tabs.Screen
        name="work"
        options={{
          title: t('Work'),
          // Only for people who belong to an organization.
          href: hasActiveOrg ? undefined : null,
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused} name="work" color={color} />,
        }}
      />
      <Tabs.Screen
        name="members"
        options={{
          title: t('Members'),
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused} name="members" color={color} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: t('Chat'),
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused} name="chat" color={color} />,
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('Settings'),
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused} name="settings" color={color} />,
        }}
      />
    </Tabs>
  );
}
