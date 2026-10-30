// imports ng the Stack component from expo-router
import { Stack } from "expo-router";


// Defining the ForgotPasswordLayout component
export default function ForgotLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="forgot-password" options={{ animation: 'slide_from_right' }}/>
      <Stack.Screen name="verify-email-password" options={{ animation: 'slide_from_right' }}/>
      <Stack.Screen name="verify-create-new-password" options={{ animation: 'slide_from_right' }}/>
    </Stack>
  );
}

// In this layout file, we define a stack navigator for the forgot password flow.
// The Stack component from expo-router is used to create a stack of screens.
// Three screens: "forgot-password", "verify-email-password", and "verify-create-new-password".
// Yung header is yung parang tab or title bar sa taas ng screen. (hidden ngani)

// StackLayout is yung nag-aayos ng navigation flow sa loob ng forgot password feature.
// Kung baga if walang layout na ito, hindi magkakaroon ng organized navigation yung mga screens na ito.
// Hindi makikita yung mga screens na ito sa navigation hierarchy ng app without this layout.
// Every Folder directory must have its own layout


// Step by Step : forgot-password -> verify-email-password -> verify-create-new-password