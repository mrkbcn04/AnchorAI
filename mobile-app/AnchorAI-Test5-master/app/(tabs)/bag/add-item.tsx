import { useUser } from "@clerk/clerk-expo";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import NetInfo from "@react-native-community/netinfo";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "../../../context/ThemeContext";
import AddItemUnitPicker from "../../components/AddItemUnitPicker";
import LimitExceeded from "../../components/LimitExceeded";
import LoadingDots from "../../components/LoadingDots";
import { BagItem, Category, MAX_BAG_ITEMS, useBag } from "./bag-content";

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

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const APP_COLOR = "#DF475A";
const DANGER_COLOR = "#DC2626";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 54;
const BUTTON_DEPTH = 6;
const charsToInsertOnOptional: string = "(optional)";
const MAX_CHARS = 1500;

const WATER_UNITS = [
  "Mililiters (ml)",
  "Liter (L)",
  "Ounce (oz)",
  "Gallon (gal)",
];
const SERVING_UNITS = [
  "Grams (g)",
  "Kilograms (kg)",
  "Miligrams (mg)",
  "Ounce (oz)",
  "Packs",
];

const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

const getThemeColors = (isDarkMode: boolean) => ({
  background: isDarkMode ? "#0B1120" : "#FAFAFA",
  card: isDarkMode ? "#1E293B" : "#FFFFFF",
  border: isDarkMode ? "#334155" : "#EFEFEF",
  text: isDarkMode ? "#F8FAFC" : "#333333",
  textSecondary: isDarkMode ? "#94A3B8" : "#666666",
  inputBg: isDarkMode ? "#0F172A" : "#FFFFFF",
  inputDisabledBg: isDarkMode ? "rgba(255,255,255,0.03)" : "#F3F4F6",
  c1: isDarkMode ? "rgba(240, 112, 127, 0.10)" : "rgba(222, 74, 91, 0.07)",
  c2: isDarkMode ? "rgba(148, 163, 184, 0.07)" : "rgba(222, 74, 91, 0.04)",
  c3: isDarkMode ? "rgba(240, 112, 127, 0.08)" : "rgba(222, 74, 91, 0.06)",
});

const getCategoryIcon = (
  category: string,
): keyof typeof MaterialCommunityIcons.glyphMap => {
  switch (category) {
    case "Food":
      return "silverware-fork-knife";
    case "Water":
      return "water";
    case "Medicine":
      return "pill";
    case "Clothing":
      return "tshirt-crew";
    case "Flashlight":
      return "flashlight";
    case "Documents":
      return "file-document";
    case "First Aid Kit":
      return "medical-bag";
    case "Electronics":
      return "battery-charging";
    case "Others":
      return "dots-horizontal-circle";
    default:
      return "bag-personal";
  }
};

const getCategoryColor = (category: string): string => {
  switch (category) {
    case "Food":
      return "#3ca81eff";
    case "Water":
      return "#3B82F6";
    case "Medicine":
      return "#cb13bbff";
    case "First Aid Kit":
      return "#EF4444";
    case "Clothing":
      return "#777437ff";
    case "Flashlight":
      return "#FBBF24";
    case "Documents":
      return "#6B7280";
    case "Electronics":
      return "#0cb8d6ff";
    case "Others":
      return "#70a290";
    default:
      return "#8B8B8B";
  }
};

const getServingLabel = (category: string): string => {
  if (category === "Food" || category === "Medicine") return "Serving Size";
  if (category === "Water") return "Net Volume";
  if (
    [
      "Clothing",
      "Flashlight",
      "Documents",
      "First Aid Kit",
      "Electronics",
    ].includes(category)
  )
    return "Weight";
  return "Serving Size / Weight";
};

const getTomorrowDate = (): Date => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return tomorrow;
};

const formatExpiryDateInput = (raw: string) => {
  let digits = raw.replace(/\D/g, "").slice(0, 8);
  let month = digits.slice(0, 2);
  let day = digits.slice(2, 4);
  let year = digits.slice(4, 8);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentYear = today.getFullYear();

  if (month.length === 2) {
    let m = parseInt(month, 10);
    if (m < 1) m = 1;
    if (m > 12) m = 12;
    month = m.toString().padStart(2, "0");
  }

  if (day.length === 2) {
    let d = parseInt(day, 10);
    const refYear = year.length === 4 ? parseInt(year, 10) : currentYear;
    const refMonth = month.length === 2 ? parseInt(month, 10) : 1;
    const maxDay = new Date(refYear, refMonth, 0).getDate();
    if (d < 1) d = 1;
    if (d > maxDay) d = maxDay;
    day = d.toString().padStart(2, "0");
  }

  if (year.length === 4) {
    let y = parseInt(year, 10);
    if (y < currentYear) y = currentYear;
    if (y > 2100) y = 2100;
    year = y.toString();

    if (month.length === 2 && day.length === 2) {
      const inputDate = new Date(y, parseInt(month, 10) - 1, parseInt(day, 10));
      inputDate.setHours(0, 0, 0, 0);

      if (inputDate <= today) {
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        month = (tomorrow.getMonth() + 1).toString().padStart(2, "0");
        day = tomorrow.getDate().toString().padStart(2, "0");
        year = tomorrow.getFullYear().toString();
      }
    }
  }

  let formatted = month;
  if (day.length > 0) formatted += "/" + day;
  if (year.length > 0) formatted += "/" + year;

  return { formatted, month, day, year };
};

export default function AddItemPage() {
  const router = useRouter();
  const { addItem, items } = useBag();
  const { user } = useUser();
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const [limitExceededInfo, setLimitExceededInfo] = useState<{
    currentTotal: number;
    attemptedQuantity: number;
  } | null>(null);
  const [hasExpiry, setHasExpiry] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");

  const [servingQty, setServingQty] = useState("");
  const [servingUnit, setServingUnit] = useState("g");
  const [showUnitPicker, setShowUnitPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [expiryDateText, setExpiryDateText] = useState("");

  const params = useLocalSearchParams();
  const initialCategory = params.category as Category | undefined;

  const [step, setStep] = useState<"category" | "form">(
    initialCategory ? "form" : "category",
  );

  const [formData, setFormData] = useState<BagItem>({
    id: "",
    category: initialCategory || "Food",
    name: "",
    quantity: "1",
    expiryDate: { mm: "", dd: "", yyyy: "" },
    notes: "",
    servingSize: "",
  });
  const [errors, setErrors] = useState<{
    name?: string;
    quantity?: string;
    expiryDate?: string;
    servingQty?: string;
  }>({});

  const categories: Category[] = [
    "Food",
    "Water",
    "Medicine",
    "Clothing",
    "Flashlight",
    "Documents",
    "First Aid Kit",
    "Electronics",
    "Others",
  ];

  const isFormComplete = Boolean(
    formData.name.trim() &&
    formData.quantity.trim() &&
    (!hasExpiry ||
      (formData.expiryDate.mm &&
        formData.expiryDate.dd &&
        formData.expiryDate.yyyy)),
  );

  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(0)).current;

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

  const handleButtonPressIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 80,
      useNativeDriver: true,
    }).start();
  };
  const handleButtonPressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 0,
      friction: 3.5,
      tension: 180,
      useNativeDriver: true,
    }).start();
  };
  const buttonTranslateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, BUTTON_DEPTH],
  });

  const handleBackOrStep = withPreventDoubleTap(() => {
    if (step === "form" && !initialCategory) setStep("category");
    else router.back();
  });

  const handleCategorySelect = (cat: Category) => {
    setFormData({
      id: "",
      category: cat,
      name: "",
      quantity: "1",
      expiryDate: { mm: "", dd: "", yyyy: "" },
      notes: "",
      servingSize: "",
    });
    setServingQty("");
    setExpiryDateText("");
    setHasExpiry(true);
    setErrors({});
    if (cat === "Water") setServingUnit("L");
    else setServingUnit("g");
    setStep("form");
  };

  const CATEGORIES_WITH_WATER_UNITS: Category[] = [
    "Food",
    "Medicine",
    "First Aid Kit",
    "Others",
  ];
  const currentUnits = CATEGORIES_WITH_WATER_UNITS.includes(formData.category)
    ? [
        ...SERVING_UNITS,
        ...WATER_UNITS.filter((u) => !SERVING_UNITS.includes(u)),
      ]
    : SERVING_UNITS;

  const handleQuantityChange = (text: string) => {
    let numericVal = text.replace(/\D/g, "");
    if (numericVal === "") {
      handleChange("quantity", "");
      return;
    }
    if (numericVal.length > 3) numericVal = numericVal.slice(0, 3);
    let num = parseInt(numericVal, 10);

    const activeItems = items.filter((i: BagItem) => !i.isTrashed);
    const currentTotal = activeItems.reduce(
      (acc: number, item: BagItem) => acc + (parseInt(item.quantity, 10) || 0),
      0,
    );
    const remainingCapacity = MAX_BAG_ITEMS - currentTotal;
    if (num > remainingCapacity) num = remainingCapacity;
    handleChange("quantity", num.toString());
  };

  const handleServingQtyChange = (text: string) => {
    let cleaned = text.replace(/[^0-9.]/g, "");
    const parts = cleaned.split(".");
    if (parts.length > 2) cleaned = parts[0] + "." + parts.slice(1).join("");
    const finalParts = cleaned.split(".");
    let intPart = finalParts[0].replace(/,/g, "");
    if (intPart.length > 4) intPart = intPart.slice(0, 4);
    intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    if (finalParts.length > 1) {
      const decPart = finalParts[1].slice(0, 2);
      setServingQty(`${intPart}.${decPart}`);
    } else {
      setServingQty(intPart);
    }
    if (errors.servingQty)
      setErrors((prev: any) => ({ ...prev, servingQty: undefined }));
  };

  const validate = () => {
    let isValid = true;
    const newErrors: any = {};
    if (!formData.name.trim()) {
      newErrors.name = "Name is required.";
      isValid = false;
    }
    if (!formData.quantity.trim()) {
      newErrors.quantity = "Quantity is required.";
      isValid = false;
    } else if (Number(formData.quantity) <= 0) {
      newErrors.quantity = "Quantity must be > 0.";
      isValid = false;
    } else if (!Number.isInteger(Number(formData.quantity))) {
      newErrors.quantity = "Must be integer.";
      isValid = false;
    }

    if (servingQty.trim()) {
      const numServing = Number(servingQty.replace(/,/g, ""));
      if (isNaN(numServing) || numServing <= 0) {
        newErrors.servingQty = "Must be a valid number > 0.";
        isValid = false;
      }
    }

    if (hasExpiry) {
      const { mm, dd, yyyy } = formData.expiryDate;
      if (!mm.trim() || !dd.trim() || !yyyy.trim()) {
        newErrors.expiryDate = "Complete expiry date is required.";
        isValid = false;
      } else {
        const expiry = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (expiry <= today) {
          newErrors.expiryDate = "Expiry date cannot be today or in the past.";
          isValid = false;
        }
      }
    }
    setErrors(newErrors);
    return isValid;
  };

  const handleSave = async () => {
    const activeItems = items.filter((i: BagItem) => !i.isTrashed);
    const currentTotal = activeItems.reduce(
      (acc: number, item: BagItem) => acc + (parseInt(item.quantity, 10) || 0),
      0,
    );
    const attemptedQuantity = parseInt(formData.quantity, 10) || 0;

    if (currentTotal + attemptedQuantity > MAX_BAG_ITEMS) {
      setLimitExceededInfo({ currentTotal, attemptedQuantity });
      return;
    }
    if (!validate()) return;

    setLoadingLabel("Saving...");
    setIsSaving(true);

    const finalServingSize = servingQty.trim()
      ? `${servingQty} ${servingUnit}`
      : "";
    const netInfo = await NetInfo.fetch();
    let accountId = await AsyncStorage.getItem("accountId");
    if (!accountId && user && user.id) accountId = user.id;

    let mongoId: string | undefined = undefined;
    let isSuccess = false;

    const payload = {
      accountId: accountId,
      name: formData.name,
      category: formData.category,
      quantity: formData.quantity,
      expiryDate: hasExpiry ? formData.expiryDate : undefined,
      servingSize: finalServingSize,
      notes: formData.notes,
    };

    if (netInfo.isConnected && accountId) {
      try {
        const response = await fetch(`${API_URL}/api/bag/add-item`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify(payload),
        });
        if (response.ok) {
          const data = await response.json();
          mongoId = data._id;
          isSuccess = true;
        }
      } catch (error) {}
    }

    const finalItem: BagItem = {
      ...formData,
      id: Date.now().toString(),
      _id: mongoId,
      expiryDate: hasExpiry
        ? formData.expiryDate
        : { mm: "", dd: "", yyyy: "" },
      servingSize: finalServingSize,
    };

    if (!isSuccess && accountId) {
      try {
        const queueStr = await AsyncStorage.getItem("pending-adds");
        const queue = queueStr ? JSON.parse(queueStr) : [];
        queue.push({ ...payload, id: finalItem.id });
        await AsyncStorage.setItem("pending-adds", JSON.stringify(queue));
      } catch (e) {}
    }

    addItem(finalItem);
    setTimeout(() => {
      setIsSaving(false);
      router.back();
    }, 1000);
  };

  const handleChange = (field: keyof BagItem, value: string) => {
    setFormData((prev: BagItem) => ({ ...prev, [field]: value }));
    if (errors[field as keyof typeof errors])
      setErrors((prev: any) => ({ ...prev, [field]: undefined }));
  };

  const handleExpiryTextChange = (text: string) => {
    const { formatted, month, day, year } = formatExpiryDateInput(text);
    setExpiryDateText(formatted);
    if (formatted.length === 10)
      setFormData((prev: BagItem) => ({
        ...prev,
        expiryDate: { mm: month, dd: day, yyyy: year },
      }));
    else
      setFormData((prev: BagItem) => ({
        ...prev,
        expiryDate: { mm: "", dd: "", yyyy: "" },
      }));
    if (errors.expiryDate)
      setErrors((prev: any) => ({ ...prev, expiryDate: undefined }));
  };

  const handleDatePickerChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (selectedDate && hasExpiry) {
      const mm = String(selectedDate.getMonth() + 1).padStart(2, "0");
      const dd = String(selectedDate.getDate()).padStart(2, "0");
      const yyyy = String(selectedDate.getFullYear());
      setExpiryDateText(`${mm}/${dd}/${yyyy}`);
      setFormData((prev: BagItem) => ({
        ...prev,
        expiryDate: { mm, dd, yyyy },
      }));
      if (errors.expiryDate)
        setErrors((prev: any) => ({ ...prev, expiryDate: undefined }));
    }
  };

  const getPickerDate = () => {
    const earliest = getTomorrowDate();
    const { mm, dd, yyyy } = formData.expiryDate;
    if (mm && dd && yyyy) {
      const stored = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
      return stored < earliest ? earliest : stored;
    }
    return earliest;
  };

  const categoryColor = getCategoryColor(formData.category);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LoadingDots visible={isSaving} label={loadingLabel} />

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle1,
            {
              backgroundColor: colors.c1,
              transform: [{ translateY: circle1Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle2,
            {
              backgroundColor: colors.c2,
              transform: [{ translateY: circle2Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle3,
            {
              backgroundColor: colors.c3,
              transform: [{ translateY: circle3Anim }],
            },
          ]}
        />
      </View>

      <View
        style={[
          styles.modalHeader,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity onPress={handleBackOrStep}>
          <Ionicons name="arrow-back" size={24} color={APP_COLOR} />
        </TouchableOpacity>
        <Text style={[styles.modalTitle, { color: colors.text }]}>
          {step === "category" ? "Add Item" : `Add ${formData.category}`}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {step === "category" ? (
          <ScrollView contentContainerStyle={styles.gridContainer}>
            <Text style={[styles.gridIntro, { color: colors.textSecondary }]}>
              What are you packing? Pick a category to get started.
            </Text>
            <View style={styles.gridRow}>
              {categories.map((catName) => {
                const catColor = getCategoryColor(catName);
                return (
                  <TouchableOpacity
                    key={catName}
                    style={[
                      styles.categoryCard,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                    activeOpacity={0.85}
                    onPress={() => handleCategorySelect(catName)}
                  >
                    <View
                      style={[
                        styles.categoryIconTile,
                        { backgroundColor: withAlpha(catColor, "1F") },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={getCategoryIcon(catName)}
                        size={30}
                        color={catColor}
                      />
                    </View>
                    <Text style={[styles.categoryText, { color: colors.text }]}>
                      {catName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={styles.formContainer}>
            <LinearGradient
              colors={[
                withAlpha(categoryColor, "33"),
                withAlpha(categoryColor, "0D"),
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.imageWrapper}
            >
              <MaterialCommunityIcons
                name={getCategoryIcon(formData.category)}
                size={54}
                color={categoryColor}
              />
            </LinearGradient>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Name Of {formData.category}{" "}
                <Text style={styles.required}>*</Text>
                <Text style={styles.hint}> (Required)</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                  errors.name && styles.inputError,
                ]}
                value={formData.name}
                placeholderTextColor={colors.textSecondary}
                placeholder={`e.g. ${formData.category === "Food" ? "Cup noodles" : "Item Name"}`}
                onChangeText={(t) => handleChange("name", t)}
              />
              {errors.name && (
                <Text style={styles.errorText}>{errors.name}</Text>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Quantity <Text style={styles.required}>*</Text>
                <Text style={styles.hint}> (Required)</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                  errors.quantity && styles.inputError,
                ]}
                value={formData.quantity}
                keyboardType="numeric"
                textContentType="none"
                autoComplete="off"
                importantForAutofill="no"
                placeholderTextColor={colors.textSecondary}
                placeholder="e.g. 1 , 50, 100"
                onChangeText={handleQuantityChange}
              />
              {errors.quantity && (
                <Text style={styles.errorText}>{errors.quantity}</Text>
              )}
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text
                  style={[
                    styles.label,
                    { color: colors.textSecondary, flexShrink: 1 },
                  ]}
                >
                  Expiry Date
                  {hasExpiry && <Text style={styles.required}> *</Text>}
                  {hasExpiry && <Text style={styles.hint}> (Required)</Text>}
                </Text>
                <TouchableOpacity
                  style={styles.checkboxContainer}
                  onPress={() => {
                    setHasExpiry(!hasExpiry);
                    if (!hasExpiry)
                      setErrors((prev: any) => ({
                        ...prev,
                        expiryDate: undefined,
                      }));
                  }}
                >
                  <Text
                    style={[
                      styles.checkboxLabel,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Has Expiry?
                  </Text>
                  <Ionicons
                    name={hasExpiry ? "checkbox" : "square-outline"}
                    size={22}
                    color={APP_COLOR}
                  />
                </TouchableOpacity>
              </View>
              <View
                style={[
                  styles.dateInputWrapper,
                  {
                    backgroundColor: !hasExpiry
                      ? colors.inputDisabledBg
                      : colors.inputBg,
                    borderColor: errors.expiryDate
                      ? DANGER_COLOR
                      : colors.border,
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.dateInputText,
                    { color: !hasExpiry ? colors.textSecondary : colors.text },
                  ]}
                  value={expiryDateText}
                  onChangeText={handleExpiryTextChange}
                  placeholder="MM/DD/YYYY"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="number-pad"
                  maxLength={10}
                  editable={hasExpiry}
                />
                <TouchableOpacity
                  onPress={() => hasExpiry && setShowDatePicker(true)}
                  disabled={!hasExpiry}
                  style={{ paddingLeft: 10 }}
                >
                  <Feather
                    name="calendar"
                    size={20}
                    color={!hasExpiry ? colors.border : colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
              {errors.expiryDate && (
                <Text style={styles.errorText}>{errors.expiryDate}</Text>
              )}
              {showDatePicker && hasExpiry && (
                <DateTimePicker
                  value={getPickerDate()}
                  mode="date"
                  minimumDate={getTomorrowDate()}
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onChange={handleDatePickerChange}
                  themeVariant={isDarkMode ? "dark" : "light"}
                />
              )}
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  {getServingLabel(formData.category)} {charsToInsertOnOptional}
                </Text>
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <TextInput
                  style={[
                    styles.input,
                    {
                      flex: 1,
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  value={servingQty}
                  placeholder="0.0"
                  keyboardType="numeric"
                  textContentType="none"
                  autoComplete="off"
                  importantForAutofill="no"
                  placeholderTextColor={colors.textSecondary}
                  onChangeText={handleServingQtyChange}
                />
                <TouchableOpacity
                  style={[
                    styles.dropdownButton,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => setShowUnitPicker(true)}
                >
                  <Text style={[styles.dropdownText, { color: colors.text }]}>
                    {servingUnit}
                  </Text>
                  <Ionicons
                    name="chevron-down"
                    size={16}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
              {errors.servingQty && (
                <Text style={styles.errorText}>{errors.servingQty}</Text>
              )}
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Notes {charsToInsertOnOptional}
                </Text>
                <Text
                  style={[styles.charCount, { color: colors.textSecondary }]}
                >
                  {formData.notes?.length || 0}/{MAX_CHARS}
                </Text>
              </View>
              <TextInput
                style={[
                  styles.input,
                  {
                    minHeight: 80,
                    textAlignVertical: "top",
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                value={formData.notes}
                placeholder="Storage notes, instructions..."
                placeholderTextColor={colors.textSecondary}
                maxLength={MAX_CHARS}
                multiline={true}
                onChangeText={(t) => handleChange("notes", t)}
              />
            </View>

            <View style={styles.saveButtonWrapper}>
              <View
                style={[
                  styles.saveButtonBase,
                  (!isFormComplete || isSaving) && {
                    backgroundColor: "#9CA3AF",
                  },
                ]}
              />
              <Animated.View
                style={[
                  styles.saveButtonCap,
                  { transform: [{ translateY: buttonTranslateY }] },
                ]}
              >
                <TouchableOpacity
                  activeOpacity={1}
                  onPress={handleSave}
                  onPressIn={handleButtonPressIn}
                  onPressOut={handleButtonPressOut}
                  style={styles.saveButtonPressable}
                  disabled={!isFormComplete || isSaving}
                >
                  <LinearGradient
                    colors={
                      !isFormComplete || isSaving
                        ? ["#E5E7EB", "#D1D5DB", "#D1D5DB"]
                        : ["#EB5C6D", APP_COLOR, "#C23A4B"]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.saveButton}
                  >
                    <Text
                      style={[
                        styles.saveButtonText,
                        (!isFormComplete || isSaving) && { color: "#6B7280" },
                      ]}
                    >
                      Add Item
                    </Text>
                    <Ionicons
                      name="add-circle"
                      size={19}
                      color={!isFormComplete || isSaving ? "#6B7280" : "#fff"}
                      style={{ marginLeft: 8 }}
                    />
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      <LimitExceeded
        visible={limitExceededInfo !== null}
        currentTotal={limitExceededInfo?.currentTotal ?? 0}
        attemptedQuantity={limitExceededInfo?.attemptedQuantity ?? 0}
        limit={MAX_BAG_ITEMS}
        onClose={() => setLimitExceededInfo(null)}
      />
      <AddItemUnitPicker
        visible={showUnitPicker}
        onClose={() => setShowUnitPicker(false)}
        units={currentUnits}
        selectedUnit={servingUnit}
        onSelect={(item) => {
          setServingUnit(item);
          setShowUnitPicker(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pageCircle: { position: "absolute", borderRadius: 999 },
  pageCircle1: { width: 220, height: 220, top: -60, right: -80 },
  pageCircle2: { width: 180, height: 180, top: 420, left: -80 },
  pageCircle3: { width: 240, height: 240, bottom: -100, right: -70 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderWidth: 1,
    zIndex: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: "bold" },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 15,
    justifyContent: "space-between",
    paddingBottom: 180,
  },
  gridIntro: { fontSize: 14, marginBottom: 16, width: "100%" },
  gridRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  categoryCard: {
    width: "48%",
    padding: 16,
    borderRadius: 20,
    alignItems: "center",
    marginBottom: 14,
    borderWidth: 1,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  categoryIconTile: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  categoryText: { fontWeight: "600", fontSize: 14 },
  formContainer: { padding: 20, paddingBottom: 140 },
  imageWrapper: {
    alignSelf: "center",
    marginBottom: 25,
    width: 108,
    height: 108,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  inputGroup: { marginBottom: 20 },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  label: { fontSize: 14, fontWeight: "600" },
  required: { color: APP_COLOR },
  hint: { fontSize: 11, fontStyle: "italic", color: "#9CA3AF" },
  charCount: { fontSize: 12 },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  checkboxLabel: { fontSize: 13, fontWeight: "500", paddingRight: 6 },
  input: { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 16 },
  dateInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 52,
  },
  dateInputText: { flex: 1, fontSize: 16 },
  inputError: { borderColor: DANGER_COLOR, borderWidth: 1.5 },
  errorText: { fontSize: 13, color: DANGER_COLOR, marginTop: 4 },
  saveButtonWrapper: {
    width: "100%",
    height: BUTTON_HEIGHT + BUTTON_DEPTH,
    marginTop: 10,
  },
  saveButtonBase: {
    position: "absolute",
    left: 0,
    right: 0,
    top: BUTTON_DEPTH,
    height: BUTTON_HEIGHT,
    borderRadius: 9999,
    backgroundColor: BUTTON_BASE_COLOR,
  },
  saveButtonCap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: BUTTON_HEIGHT,
  },
  saveButtonPressable: { flex: 1, borderRadius: 9999 },
  saveButton: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    color: "white",
    fontWeight: "700",
    fontSize: 17,
    letterSpacing: 0.3,
  },
  dropdownButton: {
    width: 100,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownText: { fontSize: 16 },
});
