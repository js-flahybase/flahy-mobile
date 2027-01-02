import { colors } from '../theme/colors';
import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Text } from './AppText';

interface TabSwitcherProps {
  tabs: string[];
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export const TabSwitcher: React.FC<TabSwitcherProps> = ({ 
  tabs, 
  activeTab, 
  onTabChange 
}) => {
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 999, padding: 4, flexDirection: 'row', height: 48, marginBottom: 24 }}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab;
        return (
          <TouchableOpacity
            key={tab}
            onPress={() => onTabChange(tab)}
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 999,
              backgroundColor: isActive ? colors.primary : 'transparent',
              shadowColor: isActive ? '#000' : undefined,
              shadowOffset: isActive ? { width: 0, height: 1 } : undefined,
              shadowOpacity: isActive ? 0.1 : undefined,
              shadowRadius: isActive ? 2 : undefined,
              elevation: isActive ? 1 : undefined
            }}
          >
            <Text 
              style={{
                fontWeight: '500',
                fontSize: 14,
                color: isActive ? colors['on-primary'] : colors['text-secondary']
              }}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};
