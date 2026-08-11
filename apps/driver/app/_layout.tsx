import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0f2b22" },
          headerTintColor: "#e8f3ee",
          contentStyle: { backgroundColor: "#f3f6f4" },
        }}
      >
        <Stack.Screen name="index" options={{ title: "PDMS Driver" }} />
        <Stack.Screen name="profile" options={{ title: "My profile" }} />
        <Stack.Screen name="chat" options={{ title: "Support" }} />
        <Stack.Screen name="deliveries/[id]" options={{ title: "Delivery" }} />
        <Stack.Screen name="scan" options={{ title: "Scan order" }} />
      </Stack>
    </>
  );
}
