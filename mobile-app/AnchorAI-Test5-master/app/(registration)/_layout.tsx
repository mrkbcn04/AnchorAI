// import stack sa expo 

import { Stack } from "expo-router";

// Defining the Registration component
export default function RegistrationLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="registration" />
      <Stack.Screen name="registration-part-2" options={{ animation: 'slide_from_right' }}/>
      <Stack.Screen name="registration-part-3" options={{ animation: 'slide_from_right' }}/>
      <Stack.Screen name="privacy-policy" /> 
      <Stack.Screen name="terms-of-service" />
      <Stack.Screen name="verify-registration" options={{ animation: 'slide_from_right' }}/>
    </Stack>
  );
}


// In this layout file, we define a stack navigator for the Registration flow.
// The Stack component from expo-router is used to create a stack of screens.
// One screen: "registration", registration-part-2, so on.......
// Yung header is yung parang tab or title bar sa taas ng screen. (hidden ngani)

// Every Folder directory must have its own layout