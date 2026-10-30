import { useAuth, useClerk, useUser } from "@clerk/clerk-expo";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { router, useFocusEffect } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";

import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import DeviceInfo from "react-native-device-info";
import BarangayPicker from "../../components/BarangayPicker";
import BirthdateValidation from "../../components/BirthdateValidation";
import ChangeFullNameProfileNotice from "../../components/ChangeFullNameProfileNotice";
import DeleteAccountConfirmation from "../../components/DeleteAccountConfirmation";
import LoadingDots from "../../components/LoadingDots";
import ProfilePictureUpdated from "../../components/ProfilePictureUpdated";
import ProfileUpdated from "../../components/ProfileUpdated";
import ProfileWarning from "../../components/ProfileWarning";
import ProfilePictureOptionsModal from "../../components/ProfilePictureOptionsModal";
import OfflineModeAccount from "../../components/OfflineModeAccount";
import FileStoragePermission from "@/app/components/FileStoragePermission";
import PhotoAccessAlertModal from "@/app/components/PhotoAccessAlertModal";
import { hasAskedGalleryPermission } from "@/app/utils/galleryPermission";
import { useTheme } from "../../../context/ThemeContext";

let isNavigating = false;
const withPreventDoubleTap = (func: any) => {
  return (...args: any[]) => {
    if (isNavigating) return;
    isNavigating = true;
    setTimeout(() => {
      isNavigating = false;
    }, 500);
    func(...args);
  };
};

// In-memory profile cache for instant screen re-entry
let profileMemoryCache: any = null;

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const APP_COLOR = "#DF475A";
const APP_COLOR_DARK = "#9A1F2E";

type EditField = "username" | "birthday" | "barangay" | null;

const barangays: string[] = [
  "Assumption",
  "Bagong Buhay I",
  "Bagong Buhay II",
  "Bagong Buhay III",
  "Citrus",
  "Cuidad Real",
  "Dulong Bayan",
  "Fatima I",
  "Fatima II",
  "Fatima III",
  "Fatima IV",
  "Fatima V",
  "Fransisco Homes - Guijo",
  "Fransisco Homes - Narra",
  "Fransisco Homes - Mulawin",
  "Fransisco Homes - Yakal",
  "Gaya-gaya",
  "Graceville",
  "Gumaok Central",
  "Gumaok East",
  "Gumaok West",
  "Kaybanban",
  "Kaypian",
  "Lawang Pari",
  "Marharlika",
  "Minuyan I",
  "Minuyan II",
  "Minuyan III",
  "Minuyan IV",
  "Minuyan V",
  "Minuyan Proper",
  "Muzon East",
  "Muzon West",
  "Muzon Proper",
  "Muzon South",
  "Paradise III",
  "Poblacion",
  "Poblacion I",
  "San Isidro",
  "San Manuel",
  "San Pedro",
  "San Martin I",
  "San Martin II",
  "San Martin III",
  "San Martin IV",
  "San Martin De Porres",
  "San Rafael I",
  "San Rafael II",
  "San Rafael III",
  "San Rafael IV",
  "San Rafael V",
  "San Roque",
  "Sapang Palay Proper",
  "Sta. Cruz I",
  "Sta. Cruz II",
  "Sta. Cruz III",
  "Sta. Cruz IV",
  "Sta. Cruz V",
  "Sto. Cristo",
  "Sto. Niño I",
  "Sto. Niño II",
  "Tungkong Mangga",
];

function SkeletonBlock({
  width,
  height,
  borderRadius = 8,
  style,
  isDarkMode,
}: {
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: any;
  isDarkMode: boolean;
}) {
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: isDarkMode ? "#334155" : "#E2E8F0",
          opacity: pulseAnim,
        },
        style,
      ]}
    />
  );
}

function BouncyButton({
  onPress,
  faceColor,
  edgeColor,
  depth = 5,
  radius = 14,
  disabled,
  style,
  faceStyle,
  children,
}: any) {
  const press = useRef(new Animated.Value(0)).current;
  const animateTo = (toValue: 0 | 1) => {
    Animated.spring(press, {
      toValue,
      useNativeDriver: true,
      speed: toValue === 1 ? 70 : 24,
      bounciness: toValue === 1 ? 0 : 18,
    }).start();
  };
  const translateY = press.interpolate({
    inputRange: [0, 1],
    outputRange: [0, depth],
  });
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animateTo(1)}
      onPressOut={() => animateTo(0)}
      style={[{ paddingBottom: depth, opacity: disabled ? 0.7 : 1 }, style]}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: depth,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: edgeColor,
          borderRadius: radius,
        }}
      />
      <Animated.View
        style={[
          {
            backgroundColor: faceColor,
            borderRadius: radius,
            transform: [{ translateY }],
          },
          faceStyle,
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

function ProfileField({
  label,
  value,
  icon,
  isEditable,
  onPress,
  styles,
  textColor,
  offlineStyle,
  isSkeleton,
  isDarkMode,
}: any) {
  return (
    <TouchableOpacity
      style={styles.fieldContainer}
      onPress={onPress}
      disabled={!isEditable || isSkeleton}
      activeOpacity={isEditable && !isSkeleton ? 0.6 : 1}
    >
      <View style={styles.fieldIconWrap}>
        <Ionicons name={icon} size={18} color={APP_COLOR} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {isSkeleton ? (
          <SkeletonBlock
            width={140}
            height={17}
            borderRadius={5}
            isDarkMode={isDarkMode}
            style={{ marginTop: 3 }}
          />
        ) : (
          <Text style={[styles.fieldValue, { color: textColor }]}>{value}</Text>
        )}
      </View>
      {isEditable && !isSkeleton && (
        <Feather
          name="edit-2"
          size={17}
          color={APP_COLOR}
          style={offlineStyle}
        />
      )}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { user, isLoaded: clerkLoaded } = useUser();
  const { getToken } = useAuth();
  const { isDarkMode } = useTheme();

  const [dbUser, setDbUser] = useState<any>(profileMemoryCache);
  const [cachedUserData, setCachedUserData] = useState<any>(profileMemoryCache);
  const [isCacheChecking, setIsCacheChecking] =
    useState<boolean>(!profileMemoryCache);
  const [isOffline, setIsOffline] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [isDbLoading, setIsDbLoading] = useState<boolean>(!profileMemoryCache);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");
  const [refreshing, setRefreshing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [showChangeNameNotice, setShowChangeNameNotice] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [showPicSuccess, setShowPicSuccess] = useState(false);
  const [showAgeError, setShowAgeError] = useState(false);
  const [showAvatarOptions, setShowAvatarOptions] = useState(false);
  const [showFileStoragePermission, setShowFileStoragePermission] =
    useState(false);
  const [showPermissionAlert, setShowPermissionAlert] = useState(false);

  const [editField, setEditField] = useState<EditField>(null);
  const [tempUsername, setTempUsername] = useState("");
  const [tempBirthday, setTempBirthday] = useState<Date>(new Date());
  const [tempBarangay, setTempBarangay] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);

  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateFloat = (
      val: Animated.Value,
      duration: number,
      translateY: number,
    ) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: translateY,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(val, { toValue: 0, duration, useNativeDriver: true }),
        ]),
      ).start();
    };
    animateFloat(circle1Anim, 4000, -10);
    animateFloat(circle2Anim, 5000, 15);
    animateFloat(circle3Anim, 4500, -12);
  }, []);

  const sheetBgColor = isDarkMode ? "#1E293B" : "#FFFFFF";
  const cardBgColor = isDarkMode ? "#0F172A" : "#F7F7F9";
  const mainTextColor = isDarkMode ? "#F8FAFC" : "#1F2937";
  const dividerColor = isDarkMode ? "#334155" : "#E5E7EB";
  const inputBgColor = isDarkMode ? "#1E293B" : "#FFFFFF";
  const bgCircleColor = isDarkMode
    ? "rgba(240, 112, 127, 0.10)"
    : "rgba(197, 54, 70, 0.07)";
  const bgCircleAltColor = isDarkMode
    ? "rgba(148, 163, 184, 0.07)"
    : "rgba(197, 54, 70, 0.04)";

  const styles = useMemo(
    () =>
      createStyles({
        isDarkMode,
        sheetBgColor,
        cardBgColor,
        mainTextColor,
        dividerColor,
        inputBgColor,
      }),
    [isDarkMode],
  );

  const getDeviceInfo = () => {
    const os = Platform.OS === "ios" ? "iOS" : "Android";
    const model = DeviceInfo.getModel();
    return `${os}${model}`;
  };

  const getCurrentLocation = async (): Promise<string> => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return "Location Permission Denied";
      const location = (await Promise.race([
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 5000,
          distanceInterval: 0,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Location timeout")), 10000),
        ),
      ])) as Location.LocationObject;
      const place = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      if (place && place.length > 0) {
        const p = place[0];
        return [p.city, p.region, p.country].filter(Boolean).join(", ");
      }
      return "Location Found (No Address)";
    } catch (error) {
      return "Location Unavailable";
    }
  };

  useEffect(() => {
    const loadCache = async () => {
      try {
        const [profileStored, generalStored, cachedImg] = await Promise.all([
          AsyncStorage.getItem("cached_profile_data"),
          AsyncStorage.getItem("cached_user_data"),
          AsyncStorage.getItem("cached_profile_image"),
        ]);

        let parsedProfile = null;
        if (profileStored) {
          try {
            parsedProfile = JSON.parse(profileStored);
          } catch (e) {}
        }
        let parsedGeneral = null;
        if (generalStored) {
          try {
            parsedGeneral = JSON.parse(generalStored);
          } catch (e) {}
        }

        // Merge general and profile caches so complete details are always available
        const merged =
          parsedGeneral || parsedProfile
            ? {
                ...(parsedGeneral || {}),
                ...(parsedProfile || {}),
                profileImage:
                  cachedImg ||
                  parsedProfile?.profileImage ||
                  parsedGeneral?.profileImage ||
                  null,
              }
            : null;

        if (merged && (merged.email || merged.firstName || merged.username)) {
          profileMemoryCache = merged;
          setCachedUserData(merged);
        }
      } catch (e) {
      } finally {
        setIsCacheChecking(false);
      }
    };
    loadCache();
  }, []);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) =>
      setIsOffline(!state.isConnected || !state.isInternetReachable),
    );
    NetInfo.fetch().then((state) =>
      setIsOffline(!state.isConnected || !state.isInternetReachable),
    );
    return () => unsubscribe();
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchMongoData();
    }, [user]),
  );

  const syncClerkIdToDb = async (email: string) => {
    if (!user) return;
    try {
      await fetch(`${API_URL}/api/sync-google-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          email: email,
          clerkId: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
        }),
      });
      fetchMongoData(email);
    } catch (e) {}
  };

  const fetchMongoData = async (emailToFetch?: string) => {
    try {
      let email: string | null | undefined = emailToFetch;
      if (!email && user) email = user.primaryEmailAddress?.emailAddress;
      if (!email) email = await AsyncStorage.getItem("userEmail");
      if (!email) {
        setIsDbLoading(false);
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const response = await fetch(`${API_URL}/api/get-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ email }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const contentType = response.headers.get("content-type");
      if (
        response.ok &&
        contentType &&
        contentType.includes("application/json")
      ) {
        const data = await response.json();
        profileMemoryCache = data;
        setDbUser(data);
        setCachedUserData(data);

        await AsyncStorage.setItem("cached_user_data", JSON.stringify(data));
        const profileSnapshot = {
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName,
          middleInitial: data.middleInitial,
          suffix: data.suffix,
          username: data.username,
          birthdate: data.birthdate,
          birthday: data.birthday,
          barangay: data.barangay,
          profileImage: data.profileImage,
          accountId: data.accountId,
        };
        await AsyncStorage.setItem(
          "cached_profile_data",
          JSON.stringify(profileSnapshot),
        );

        // Also cache full name and profile image for index.tsx
        if (data.firstName) {
          let formattedName = `${data.firstName}`;
          if (data.middleInitial) formattedName += ` ${data.middleInitial}.`;
          if (data.lastName) formattedName += ` ${data.lastName}`;
          if (data.suffix && data.suffix !== "None")
            formattedName += ` ${data.suffix}`;
          await AsyncStorage.setItem("cached_full_name", formattedName);
        } else if (data.username) {
          await AsyncStorage.setItem("cached_full_name", data.username);
        }

        if (data.profileImage) {
          await AsyncStorage.setItem("cached_profile_image", data.profileImage);
        } else {
          await AsyncStorage.removeItem("cached_profile_image");
        }

        if (data.accountId)
          await AsyncStorage.setItem("accountId", data.accountId);
        if (user && user.id && !data.clerkId) syncClerkIdToDb(email);
      }
    } catch (error) {
    } finally {
      setIsDbLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (user) {
      await user.reload();
      await fetchMongoData(user.primaryEmailAddress?.emailAddress);
    } else {
      const storedEmail = await AsyncStorage.getItem("userEmail");
      await fetchMongoData(storedEmail ?? undefined);
    }
    setRefreshing(false);
  }, [user]);

  const processAndUploadProfile = async (uri: string) => {
    setIsLoading(true);
    try {
      const manipResult = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1080 } }],
        {
          compress: 0.8,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        },
      );
      if (manipResult.base64)
        handleProfilePictureUpdate(
          `data:image/jpeg;base64,${manipResult.base64}`,
        );
    } catch (error) {
      Alert.alert("Error", "Failed to process image.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAccount = () => {
    setShowDeleteConfirm(false);
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Denied",
        "We need access to your camera to take a photo.",
      );
      return;
    }
    let result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (!result.canceled && result.assets[0].uri)
      processAndUploadProfile(result.assets[0].uri);
  };

  const pickImage = async () => {
    const alreadyAsked = await hasAskedGalleryPermission();
    if (!alreadyAsked) {
      setShowFileStoragePermission(true);
      return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (!result.canceled && result.assets[0].uri)
      processAndUploadProfile(result.assets[0].uri);
  };

  const handleProfilePictureUpdate = async (base64Img: string) => {
    setIsLoading(true);
    const previousImage =
      dbUser?.profileImage || cachedUserData?.profileImage || undefined;

    setDbUser((prev: any) => ({ ...(prev || {}), profileImage: base64Img }));
    setCachedUserData((prev: any) => ({
      ...(prev || {}),
      profileImage: base64Img,
    }));

    try {
      let accountId = await AsyncStorage.getItem("accountId");
      if (!accountId && dbUser?.accountId) accountId = dbUser.accountId;
      if (!accountId) {
        setWarningMessage("Account ID not found. Please refresh.");
        setShowWarningModal(true);
        setIsLoading(false);
        return;
      }
      const response = await fetch(`${API_URL}/api/update-profile-picture`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ accountId: accountId, imageBase64: base64Img }),
      });
      const data = await response.json();
      if (response.ok) {
        if (profileMemoryCache) {
          profileMemoryCache = {
            ...profileMemoryCache,
            profileImage: base64Img,
          };
        }
        await AsyncStorage.setItem("cached_profile_image", base64Img);
        const existingProfileStr = await AsyncStorage.getItem(
          "cached_profile_data",
        );
        const existingProfile = existingProfileStr
          ? JSON.parse(existingProfileStr)
          : {};
        await AsyncStorage.setItem(
          "cached_profile_data",
          JSON.stringify({ ...existingProfile, profileImage: base64Img }),
        );
        setShowPicSuccess(true);
      } else {
        setDbUser((prev: any) => ({
          ...(prev || {}),
          profileImage: previousImage,
        }));
        setCachedUserData((prev: any) => ({
          ...(prev || {}),
          profileImage: previousImage,
        }));
        setWarningMessage(data.error || "Failed to upload image.");
        setShowWarningModal(true);
      }
    } catch (error) {
      setDbUser((prev: any) => ({
        ...(prev || {}),
        profileImage: previousImage,
      }));
      setCachedUserData((prev: any) => ({
        ...(prev || {}),
        profileImage: previousImage,
      }));
      setWarningMessage("Failed to update profile picture.");
      setShowWarningModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  const mongoData = dbUser || cachedUserData || {};
  const isClerk = !!user;

  const hasValidMongoData = Boolean(
    mongoData.email || mongoData.firstName || mongoData.username,
  );
  const isInitialSkeleton =
    (isCacheChecking || isDbLoading) && !hasValidMongoData;

  const email =
    mongoData.email ||
    (isClerk ? user?.primaryEmailAddress?.emailAddress : null) ||
    "No Email";

  const getFullName = () => {
    if (mongoData.firstName && mongoData.lastName) {
      let name = `${mongoData.firstName}`;
      if (mongoData.middleInitial) name += ` ${mongoData.middleInitial}.`;
      name += ` ${mongoData.lastName}`;
      if (mongoData.suffix && mongoData.suffix !== "None")
        name += ` ${mongoData.suffix}`;
      return name;
    }
    if (mongoData.firstName) return mongoData.firstName;
    if (isClerk && user.fullName) return user.fullName;
    return "User";
  };
  const fullName = getFullName();

  const username =
    mongoData.username ||
    (isClerk ? (user.unsafeMetadata?.username as string) : null);
  const birthday =
    mongoData.birthdate ||
    mongoData.birthday ||
    (isClerk ? (user.unsafeMetadata?.birthday as string) : null);
  const barangay =
    mongoData.barangay ||
    (isClerk ? (user.unsafeMetadata?.barangay as string) : null) ||
    "Not set";
  const displayName = username || fullName;

  // Show skeleton in the header if initial data is still loading OR if defaults ("User" / "No Email") would show while DB is fetching
  const showHeaderSkeleton =
    isInitialSkeleton ||
    (isDbLoading && (displayName === "User" || email === "No Email"));

  const hasAvatarUri = Boolean(
    mongoData.profileImage || (isClerk && user?.imageUrl),
  );

  const profileImageSource = mongoData.profileImage
    ? { uri: mongoData.profileImage }
    : isClerk && user?.imageUrl
      ? { uri: user.imageUrl }
      : {
          uri: "https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y",
        };

  const calculateAge = (birthdayString?: string) => {
    if (!birthdayString) return "N/A";
    const birthDate = new Date(birthdayString);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age.toString();
  };

  const formatDate = (dateString?: string | Date) => {
    if (!dateString) return "Not set";
    const date =
      typeof dateString === "string" ? new Date(dateString) : dateString;
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const guardOffline = (action: () => void) => {
    if (isOffline) {
      setShowOfflineModal(true);
      return;
    }
    action();
  };

  const openEditModal = (field: Exclude<EditField, null>) => {
    setEditField(field);
    if (field === "username") {
      setTempUsername(username || "");
    } else if (field === "birthday") {
      setTempBirthday(birthday ? new Date(birthday) : new Date());
    } else {
      setTempBarangay(
        barangay && barangay !== "Not set" ? barangay : barangays[0],
      );
    }
    setModalVisible(true);
  };

  const handleDateChange = (_event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (selectedDate) setTempBirthday(selectedDate);
  };

  const handleSave = async () => {
    setLoadingLabel("Updating Info...");
    setIsLoading(true);
    try {
      const updateData: any = {};
      if (editField === "barangay") {
        updateData.barangay = tempBarangay;
      } else if (editField === "username") {
        const processedUsername = tempUsername
          .replace(/\s+/g, "")
          .toLowerCase();
        if (!processedUsername) {
          setWarningMessage("Username cannot be empty.");
          setIsLoading(false);
          setModalVisible(false);
          setShowWarningModal(true);
          return;
        }
        const forbiddenCharsRegex = /[!@#$%^&*(){}\[\]:;"'<>,.?/+\-~`]/;
        if (forbiddenCharsRegex.test(processedUsername)) {
          setWarningMessage("Special characters are not allowed in username.");
          setIsLoading(false);
          setModalVisible(false);
          setShowWarningModal(true);
          return;
        }
        const cleanFullName = fullName.replace(/\s+/g, "").toLowerCase();
        if (processedUsername === cleanFullName) {
          setWarningMessage("Username cannot be the same as your Full Name.");
          setIsLoading(false);
          setModalVisible(false);
          setShowWarningModal(true);
          return;
        }
        updateData.username = processedUsername;
      } else if (editField === "birthday") {
        const today = new Date();
        let age = today.getFullYear() - tempBirthday.getFullYear();
        const m = today.getMonth() - tempBirthday.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < tempBirthday.getDate()))
          age--;
        if (age < 18) {
          setShowAgeError(true);
          setIsLoading(false);
          return;
        }
        updateData.birthdate = tempBirthday.toISOString();
      }

      let accountId = await AsyncStorage.getItem("accountId");
      if (!accountId && dbUser?.accountId) accountId = dbUser.accountId;

      const resolvedEmail =
        mongoData.email ||
        user?.primaryEmailAddress?.emailAddress ||
        (await AsyncStorage.getItem("userEmail")) ||
        email;
      const locationStr = await getCurrentLocation();

      const response = await fetch(`${API_URL}/api/update-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          accountId: accountId,
          email: resolvedEmail,
          ...updateData,
          deviceModel: getDeviceInfo(),
          location: locationStr,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setWarningMessage(result.message || "Failed to update profile.");
        setIsLoading(false);
        setModalVisible(false);
        setShowWarningModal(true);
        return;
      }

      if (isClerk && user) {
        const updatedMetadata: any = { ...user.unsafeMetadata };
        if (editField === "username")
          updatedMetadata.username = updateData.username;
        if (editField === "birthday")
          updatedMetadata.birthday = updateData.birthdate;
        if (editField === "barangay")
          updatedMetadata.barangay = updateData.barangay;
        await user.update({ unsafeMetadata: updatedMetadata });
      }

      await fetchMongoData(resolvedEmail);
      setModalVisible(false);
      setTimeout(() => {
        setIsLoading(false);
        setShowSuccessModal(true);
      }, 1000);
    } catch (error: any) {
      setIsLoading(false);
      setWarningMessage("Network error. Please try again.");
      setShowWarningModal(true);
    }
  };

  const handleProceedNameChange = withPreventDoubleTap(() => {
    setShowChangeNameNotice(false);
    router.push({
      pathname: "/(tabs)/account/full-name-change",
      params: {
        firstName: mongoData.firstName || user?.firstName || "",
        lastName: mongoData.lastName || user?.lastName || "",
        middleInitial: mongoData.middleInitial || "",
        suffix: mongoData.suffix || "",
      },
    });
  });

  return (
    <SafeAreaView style={styles.container}>
      <BirthdateValidation
        visible={showAgeError}
        onClose={() => setShowAgeError(false)}
      />

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle1,
            {
              backgroundColor: bgCircleColor,
              transform: [{ translateY: circle1Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle2,
            {
              backgroundColor: bgCircleAltColor,
              transform: [{ translateY: circle2Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle3,
            {
              backgroundColor: bgCircleColor,
              transform: [{ translateY: circle3Anim }],
            },
          ]}
        />
      </View>

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.iconButton}
        >
          <Ionicons name="arrow-back" size={20} color={mainTextColor} />
        </TouchableOpacity>
        <View style={{ marginLeft: 14 }}>
          <Text style={styles.headerTitle}>My Profile</Text>
          <View style={styles.titleLine} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[APP_COLOR]}
          />
        }
      >
        <View style={styles.profileHeader}>
          <View style={styles.avatarWrapper}>
            <View style={styles.avatarRing}>
              {showHeaderSkeleton && !hasAvatarUri ? (
                <SkeletonBlock
                  width={88}
                  height={88}
                  borderRadius={44}
                  isDarkMode={isDarkMode}
                />
              ) : (
                <Image source={profileImageSource} style={styles.avatar} />
              )}
            </View>
            <TouchableOpacity
              style={styles.cameraBadge}
              activeOpacity={0.8}
              disabled={showHeaderSkeleton}
              onPress={() => guardOffline(() => setShowAvatarOptions(true))}
            >
              <Ionicons name="camera" size={16} color="#FFF" />
            </TouchableOpacity>
          </View>

          {showHeaderSkeleton ? (
            <View style={{ alignItems: "center", marginTop: 2 }}>
              <SkeletonBlock
                width={150}
                height={22}
                borderRadius={6}
                isDarkMode={isDarkMode}
                style={{ marginBottom: 6 }}
              />
              <SkeletonBlock
                width={195}
                height={14}
                borderRadius={4}
                isDarkMode={isDarkMode}
              />
            </View>
          ) : (
            <>
              <Text style={styles.mainName}>{displayName}</Text>
              <Text
                style={styles.emailText}
                numberOfLines={1}
                ellipsizeMode="middle"
              >
                {email}
              </Text>
            </>
          )}
        </View>

        <Text style={styles.sectionHeader}>PERSONAL INFORMATION</Text>
        <View style={styles.groupCard}>
          <ProfileField
            label="Full Name"
            value={fullName}
            icon="person-outline"
            isEditable
            onPress={() => guardOffline(() => setShowChangeNameNotice(true))}
            styles={styles}
            textColor={mainTextColor}
            offlineStyle={isOffline ? { opacity: 0.3 } : {}}
            isSkeleton={showHeaderSkeleton}
            isDarkMode={isDarkMode}
          />
          <View style={styles.divider} />
          <ProfileField
            label="Username"
            value={username || "Set a username"}
            icon="at-outline"
            isEditable
            onPress={() => guardOffline(() => openEditModal("username"))}
            styles={styles}
            textColor={mainTextColor}
            offlineStyle={isOffline ? { opacity: 0.3 } : {}}
            isSkeleton={showHeaderSkeleton}
            isDarkMode={isDarkMode}
          />
          <View style={styles.divider} />
          <ProfileField
            label="Birthday"
            value={formatDate(birthday)}
            icon="calendar-outline"
            isEditable={false}
            onPress={() => guardOffline(() => openEditModal("birthday"))}
            styles={styles}
            textColor={mainTextColor}
            offlineStyle={isOffline ? { opacity: 0.3 } : {}}
            isSkeleton={showHeaderSkeleton}
            isDarkMode={isDarkMode}
          />
          <View style={styles.divider} />
          <ProfileField
            label="Age"
            value={calculateAge(birthday)}
            icon="hourglass-outline"
            isEditable={false}
            styles={styles}
            textColor={mainTextColor}
            isSkeleton={showHeaderSkeleton}
            isDarkMode={isDarkMode}
          />
        </View>

        <Text style={styles.sectionHeader}>LOCATION</Text>
        <View style={styles.groupCard}>
          <ProfileField
            label="Barangay"
            value={barangay}
            icon="location-outline"
            isEditable
            onPress={() => guardOffline(() => openEditModal("barangay"))}
            styles={styles}
            textColor={mainTextColor}
            offlineStyle={isOffline ? { opacity: 0.3 } : {}}
            isSkeleton={showHeaderSkeleton}
            isDarkMode={isDarkMode}
          />
        </View>

        <BouncyButton
          onPress={() => guardOffline(() => setShowDeleteConfirm(true))}
          disabled={isOffline}
          faceColor={
            isOffline ? (isDarkMode ? "#334155" : "#E5E7EB") : APP_COLOR
          }
          edgeColor={
            isOffline ? (isDarkMode ? "#1E293B" : "#D1D5DB") : APP_COLOR_DARK
          }
          depth={5}
          radius={30}
          style={{ marginTop: 20 }}
          faceStyle={{ paddingVertical: 15, alignItems: "center" }}
        >
          <Text
            style={{
              fontFamily: "Gabarito",
              fontSize: 16,
              color: isOffline
                ? isDarkMode
                  ? "#64748B"
                  : "#9CA3AF"
                : "#FFFFFF",
              fontWeight: "bold",
            }}
          >
            Deactivate Account
          </Text>
        </BouncyButton>
      </ScrollView>

      <Modal
        animationType="fade"
        transparent
        visible={modalVisible}
        statusBarTranslucent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editField === "username"
                  ? "Edit Username"
                  : editField === "birthday"
                    ? "Edit Birthday"
                    : "Edit Barangay"}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Feather name="x" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {editField === "username" ? (
                <TextInput
                  style={styles.modalInput}
                  value={tempUsername}
                  onChangeText={(text) => {
                    const cleaned = text.replace(/[\u200B-\u200D\uFEFF]/g, "");
                    if (cleaned.length > 16) return;
                    setTempUsername(cleaned);
                  }}
                  placeholder="Enter username"
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="none"
                />
              ) : editField === "birthday" ? (
                <View>
                  <TouchableOpacity
                    style={styles.datePickerTrigger}
                    onPress={() => setShowDatePicker(true)}
                  >
                    <Text style={styles.dateText}>
                      {formatDate(tempBirthday)}
                    </Text>
                    <Feather name="calendar" size={20} color={APP_COLOR} />
                  </TouchableOpacity>
                  {showDatePicker && (
                    <DateTimePicker
                      value={tempBirthday}
                      mode="date"
                      display={Platform.OS === "ios" ? "spinner" : "default"}
                      onChange={handleDateChange}
                      maximumDate={new Date()}
                      themeVariant={isDarkMode ? "dark" : "light"}
                    />
                  )}
                </View>
              ) : (
                <View>
                  <TouchableOpacity
                    style={styles.datePickerTrigger}
                    onPress={() => setShowDatePicker(true)}
                  >
                    <Text style={styles.dateText}>{tempBarangay}</Text>
                    <Ionicons name="chevron-down" size={20} color={APP_COLOR} />
                  </TouchableOpacity>

                  <BarangayPicker
                    visible={showDatePicker}
                    onClose={() => setShowDatePicker(false)}
                    barangays={barangays}
                    selectedBarangay={tempBarangay}
                    onSelect={(barangay) => {
                      setTempBarangay(barangay);
                      setShowDatePicker(false);
                    }}
                  />
                </View>
              )}
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <BouncyButton
                onPress={handleSave}
                disabled={isLoading}
                faceColor={APP_COLOR}
                edgeColor={APP_COLOR_DARK}
                depth={5}
                radius={14}
                style={{ flex: 1 }}
                faceStyle={styles.saveButtonFace}
              >
                {isLoading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.saveButtonText}>Save</Text>
                )}
              </BouncyButton>
            </View>
          </View>
        </View>
      </Modal>

      <ChangeFullNameProfileNotice
        visible={showChangeNameNotice}
        onClose={() => setShowChangeNameNotice(false)}
        onProceed={handleProceedNameChange}
      />
      <ProfileUpdated
        visible={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
      />
      <ProfilePictureUpdated
        visible={showPicSuccess}
        onClose={() => setShowPicSuccess(false)}
      />
      <ProfileWarning
        visible={showWarningModal}
        onClose={() => setShowWarningModal(false)}
        message={warningMessage}
      />
      <DeleteAccountConfirmation
        visible={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteAccount}
      />
      <ProfilePictureOptionsModal
        visible={showAvatarOptions}
        onClose={() => setShowAvatarOptions(false)}
        onTakePhoto={() => {
          setShowAvatarOptions(false);
          takePhoto();
        }}
        onPickImage={() => {
          setShowAvatarOptions(false);
          pickImage();
        }}
      />
      <FileStoragePermission
        visible={showFileStoragePermission}
        onAllow={() => {
          setShowFileStoragePermission(false);
          setTimeout(async () => {
            await AsyncStorage.setItem("fileStoragePermissionAsked", "true");
            await pickImage();
          }, 500);
        }}
        onDeny={async () => {
          setShowFileStoragePermission(false);
          await AsyncStorage.removeItem("fileStoragePermissionAsked");
        }}
      />
      <PhotoAccessAlertModal
        visible={showPermissionAlert}
        onClose={() => setShowPermissionAlert(false)}
      />
      <OfflineModeAccount
        visible={showOfflineModal}
        onClose={() => setShowOfflineModal(false)}
      />
      <LoadingDots visible={isLoading && !modalVisible} label={loadingLabel} />
    </SafeAreaView>
  );
}

const createStyles = (c: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.sheetBgColor },
    loadingContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
    },
    pageCircle: { position: "absolute", borderRadius: 999 },
    pageCircle1: { width: 260, height: 260, top: 120, right: -110 },
    pageCircle2: { width: 200, height: 200, top: 480, left: -90 },
    pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingTop: Platform.OS === "android" ? 50 : 20,
      paddingBottom: 10,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.cardBgColor,
      borderWidth: 1,
      borderColor: c.dividerColor,
      justifyContent: "center",
      alignItems: "center",
    },
    headerTitle: {
      fontFamily: "Gabarito",
      fontSize: 24,
      fontWeight: "bold",
      color: c.mainTextColor,
    },
    titleLine: {
      width: 44,
      height: 4,
      backgroundColor: APP_COLOR,
      marginTop: 6,
      borderRadius: 2,
    },
    scrollContent: {
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 140,
    },
    profileHeader: { alignItems: "center", marginBottom: 26, marginTop: 10 },
    avatarRing: {
      padding: 4,
      borderRadius: 60,
      borderWidth: 3,
      borderColor: APP_COLOR,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 6,
      backgroundColor: c.sheetBgColor,
    },
    avatar: { width: 88, height: 88, borderRadius: 44 },
    mainName: {
      fontFamily: "Gabarito",
      fontSize: 20,
      fontWeight: "bold",
      color: c.mainTextColor,
      marginBottom: 2,
    },
    emailText: {
      fontFamily: "Gabarito",
      fontSize: 12,
      color: "#9CA3AF",
      maxWidth: "85%",
    },
    sectionHeader: {
      fontFamily: "Gabarito",
      fontSize: 12,
      fontWeight: "bold",
      color: "#9CA3AF",
      letterSpacing: 1,
      marginBottom: 10,
      marginLeft: 6,
    },
    groupCard: {
      backgroundColor: c.cardBgColor,
      borderRadius: 16,
      paddingHorizontal: 16,
      marginBottom: 20,
    },
    divider: { height: 1, backgroundColor: c.dividerColor },
    fieldContainer: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 14,
    },
    fieldIconWrap: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: c.isDarkMode
        ? "rgba(222,74,91,0.16)"
        : "rgba(222,74,91,0.10)",
      justifyContent: "center",
      alignItems: "center",
      marginRight: 14,
    },
    fieldLabel: {
      fontFamily: "Gabarito",
      fontSize: 12,
      color: "#9CA3AF",
      marginBottom: 2,
    },
    fieldValue: { fontFamily: "Gabarito", fontSize: 15, fontWeight: "600" },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    modalContent: {
      backgroundColor: c.sheetBgColor,
      borderRadius: 24,
      width: "100%",
      maxWidth: 400,
      padding: 24,
      borderTopWidth: 3,
      borderTopColor: APP_COLOR,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 12,
    },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 20,
    },
    modalTitle: {
      fontFamily: "Gabarito",
      fontSize: 20,
      fontWeight: "bold",
      color: c.mainTextColor,
    },
    modalBody: { marginBottom: 24 },
    modalInput: {
      backgroundColor: c.cardBgColor,
      borderWidth: 1.5,
      borderColor: c.dividerColor,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 12,
      fontSize: 16,
      color: c.mainTextColor,
    },
    datePickerTrigger: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      backgroundColor: c.cardBgColor,
      borderWidth: 1.5,
      borderColor: c.dividerColor,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    dateText: { fontSize: 16, color: c.mainTextColor },
    pickerContainer: {
      backgroundColor: c.cardBgColor,
      borderWidth: 1.5,
      borderColor: c.dividerColor,
      borderRadius: 14,
      overflow: "hidden",
    },
    modalFooter: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
    cancelButton: {
      flex: 1,
      height: 46,
      borderRadius: 14,
      backgroundColor: c.cardBgColor,
      borderWidth: 1.5,
      borderColor: c.dividerColor,
      alignItems: "center",
      justifyContent: "center",
    },
    cancelButtonText: {
      fontFamily: "Gabarito",
      fontSize: 16,
      fontWeight: "600",
      color: "#9CA3AF",
    },
    saveButtonFace: {
      height: 46,
      alignItems: "center",
      justifyContent: "center",
    },
    saveButtonText: {
      fontFamily: "Gabarito",
      fontSize: 16,
      fontWeight: "bold",
      color: "#FFF",
    },
    avatarWrapper: { alignSelf: "center", marginBottom: 12 },
    cameraBadge: {
      position: "absolute",
      bottom: 2,
      right: 2,
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: APP_COLOR,
      borderWidth: 3,
      borderColor: c.sheetBgColor,
      justifyContent: "center",
      alignItems: "center",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 3,
      elevation: 8,
      zIndex: 2,
    },
  });
