import Constants from "expo-constants";
import { Alert } from "react-native";

const isExpoGo = Constants.appOwnership === "expo";

export const isGoogleAuthAvailable = () => !isExpoGo;

export const googleSignIn = async (): Promise<{ idToken?: string } | null> => {
    // Expo Go cannot load native Google Sign-In module
    if (isExpoGo) {
        Alert.alert(
            "Google Login Disabled",
            "Google login needs a Dev Build. Please use Email login for now."
        );
        return null;
    }

    try {
        // Dynamic import prevents Expo Go crash
        const { GoogleSignin } = await import("@react-native-google-signin/google-signin");

        GoogleSignin.configure({
            webClientId: '484384920490-vpksg3b6056582t2unacan6t3vboueh9.apps.googleusercontent.com',
        });

        const userInfo = await GoogleSignin.signIn();

        // Type casting as the dynamic import type might not be fully inferred
        const data = userInfo as any;
        return { idToken: data?.data?.idToken || data?.idToken };
    } catch (error: any) {
        console.error("Google Sign-In Error:", error);
        Alert.alert("Google Sign-In Error", error.message);
        return null;
    }
};
