import { NativeTabs } from 'expo-router/native-tabs';

import { C } from '@/ui';

export default function Abas() {
  return (
    <NativeTabs backgroundColor={C.fundo} tintColor={C.ouro} iconColor={C.apagado} labelStyle={{ color: C.apagado }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Explorar</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="book.closed" md="auto_stories" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="aventuras">
        <NativeTabs.Trigger.Label>Aventuras</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="flag" md="flag" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="criar">
        <NativeTabs.Trigger.Label>Criar</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="wand.and.stars" md="auto_fix_high" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="manual">
        <NativeTabs.Trigger.Label>Manual</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="questionmark.circle" md="help" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="config">
        <NativeTabs.Trigger.Label>Config</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="gearshape" md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
