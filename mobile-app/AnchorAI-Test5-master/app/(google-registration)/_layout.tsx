// imports ng the Stack component from expo-router
import { Stack } from "expo-router";

// Defining the GoogleRegistration component
export default function GoogleRegistration() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="birth-barangay" />
    </Stack>
  );
}

// In this layout file, we define a stack navigator for the Google registration flow.
// The Stack component from expo-router is used to create a stack of screens.
// One screen: "birth-barangay".
// Yung header is yung parang tab or title bar sa taas ng screen. (hidden ngani)

// Every Folder directory must have its own layout