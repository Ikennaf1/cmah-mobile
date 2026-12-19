import { Tabs } from 'expo-router';
import { CalendarDays, ClipboardList, Home, Menu, Users } from 'lucide-react-native';
import React from 'react';
import theme from '../../../src/theme';




export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarActiveTintColor: theme.colors.primary,

        tabBarInactiveTintColor: theme.colors.textLight,

        tabBarStyle: {
          height: 65,
          paddingTop: 8,
          paddingBottom: 8,

          backgroundColor: theme.colors.white,

          borderTopColor: theme.colors.border,

          elevation: 8,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
      }}
    >

      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',

          tabBarIcon: ({ color, size }) => (
            <Home color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="patients"
        options={{
          title: 'Patients',

          tabBarIcon: ({ color, size }) => (
            <Users color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="appointments"
        options={{
          title: 'Appointments',

          tabBarIcon: ({ color, size }) => (
            <CalendarDays color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="encounters"
        options={{
          title: 'Encounters',

          tabBarIcon: ({ color, size }) => (
            <ClipboardList color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="more"
        options={{
          title: 'More',

          tabBarIcon: ({ color, size }) => (
            <Menu color={color} size={size} />
          ),
        }}
      />

    </Tabs>
  );
}
