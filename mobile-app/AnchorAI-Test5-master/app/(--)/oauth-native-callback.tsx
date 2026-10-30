// mga imports to sa taas (like clerk-expo, expo-router, react, react-native)
import { useUser } from "@clerk/clerk-expo";
import { router } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

//-------------------------------------------------------------------------

// main function ng page na to (Javascript/TypeScript)
export default function OAuthNativeCallback() {
  const { user, isLoaded } = useUser();

  useEffect(() => {
    if (isLoaded && user) {
      // SUCCESS: Go straight to birth-barangay
      router.replace({
        pathname: "/birth-barangay",
        params: { justLoggedIn: "true" },
      });
    } else if (isLoaded && !user) {
      // FAILED/CANCELLED: Go back to login
      router.replace("/login");
    }
  }, [isLoaded, user]);

  //-------------------------------------------------------------------------

  // "HTML-like" syntax na nagde-define ng UI structure (React Native JSX)
  // indicator habang nire-resolve yung login state (actually di na makikita kasi mabilis mare-redirect agad)
  // depende nalang kung wala na yugn anchor loading screen na nasa index (saka palang lalabas to)
  // di naman buburahin yung index so possibly di na makikita tong loading screen na to

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator size="large" color="#DF475A" />
    </View>
  );
}

// PLEASE WAG BURAHIN
// ITONG FILE NA ITO, PANG SALO TO INCAASE NA I-CANCEL NI USER YUNG GOOGLE LOGIN
// PAG WALA NITO, STUCK SILA SA BLANK SCREEN PAG NAG CANCEL SILA\

// This file acts as a "Traffic Controller" or a bridge.
//  Pag nag sign in ang user via Google Login
//  itong page na to ang sasalo sa callback
// It will determine kung successful ba yung login or kinancel lang ng
// user, tapos ire-route sila sa tamang susunod na screen.
