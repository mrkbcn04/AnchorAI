import AsyncStorage from "@react-native-async-storage/async-storage";

const FLAG_KEY = "fileStoragePermissionAsked";

// Checks whether we've already shown our own explainer modal (and the user
// accepted it) — NOT whether the OS media permission is granted. Devices
// using the system Photo Picker (Android 13+, and many Android 11/12
// devices via a Google Play system update) report
// getMediaLibraryPermissionsAsync().granted as true by default, even before
// we've ever asked, because there's no real permission to grant for
// picker-only access. Checking that status here would skip our explainer
// on a genuine first-time user, so we rely solely on our own flag.
export const hasAskedGalleryPermission = async (): Promise<boolean> => {
  const asked = await AsyncStorage.getItem(FLAG_KEY);
  return asked === "true";
};

// Marks that the user accepted our explainer. launchImageLibraryAsync
// handles whatever OS permission it actually needs internally — calling
// requestMediaLibraryPermissionsAsync first is unnecessary and, on
// Photo-Picker devices, unreliable (see hasAskedGalleryPermission above).
export const requestGalleryPermission = async (): Promise<boolean> => {
  await AsyncStorage.setItem(FLAG_KEY, "true");
  return true;
};
