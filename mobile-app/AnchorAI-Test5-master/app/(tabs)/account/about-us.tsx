import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "../../../context/ThemeContext";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

// --- Types ---
interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  imageUrl: string;
  socials: {
    linkedin?: string;
    github?: string;
    twitter?: string;
  };
}

// --- Data ---
const teamData: TeamMember[] = [
  {
    id: "1",
    name: "Angelie Nicole A. Avena",
    role: "Project Manager",
    bio: "Leads the vision behind AnchorAI and keeps the team focused on building something people genuinely trust and rely on.",
    imageUrl:
      "https://res.cloudinary.com/bdcnbdww/image/upload/v1786338268/Avena_Angelie_hikfdq.jpg",
    socials: {
      github: "https://github.com/angeliea1",
      linkedin: "https://www.linkedin.com/in/angelie-avena-63025442a/",
    },
  },
  {
    id: "2",
    name: "Robert Khen D. Borromeo",
    role: "Programmer Specialist",
    bio: "Full-stack wizard with a passion for scalable architecture, clean code, and shipping features that actually hold up in production.",
    imageUrl:
      "https://res.cloudinary.com/bdcnbdww/image/upload/v1786338269/Borromeo_Robert_ya6ja6.png",
    socials: {
      github: "https://github.com/Robert-Khen10",
      linkedin: "https://www.linkedin.com/in/robert-khen-borromeo-392293289/",
    },
  },
  {
    id: "3",
    name: "Mark Luis J. Bacuño",
    role: "System Analyst",
    bio: "Specialist in API optimization, database management, and server security — the person who keeps everything running quietly in the background.",
    imageUrl:
      "https://res.cloudinary.com/bdcnbdww/image/upload/v1786338269/Bacu%C3%B1o_Mark_p7bfml.png",
    socials: {
      github: "https://github.com/mrkbcn04",
      linkedin: "https://www.linkedin.com/in/mrkbcn04/",
    },
  },
  {
    id: "4",
    name: "Leonardo R. Avena",
    role: "Quality Assurance",
    bio: "Ensuring that the system and its development meet the quality standards",
    imageUrl:
      "https://res.cloudinary.com/bdcnbdww/image/upload/v1786338269/Avena_Leonardo_eg9yad.png",
    socials: {
      github: "https://github.com/leonardoavena",
      linkedin: "https://www.linkedin.com/in/leonardo-avena-440ba1427/",
    },
  },
];

const APP_COLOR = "#DE4A5B";
const APP_COLOR_DARK = "#9A1F2E";
const APP_COLOR_LIGHT_MODE = "#DE4A5B";
const APP_COLOR_DARK_MODE = "#F97389";

// ─── Bouncy 3D press-depth wrapper ───────────────
function BouncyCard({
  onPress,
  faceColor,
  edgeColor,
  depth = 5,
  radius = 22,
  style,
  faceStyle,
  children,
}: {
  onPress: () => void;
  faceColor: string;
  edgeColor: string;
  depth?: number;
  radius?: number;
  style?: any;
  faceStyle?: any;
  children: React.ReactNode;
}) {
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
      onPress={onPress}
      onPressIn={() => animateTo(1)}
      onPressOut={() => animateTo(0)}
      style={[{ paddingBottom: depth }, style]}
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

export default function AboutUs() {
  const { isDarkMode } = useTheme();
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const accent = isDarkMode ? APP_COLOR_DARK_MODE : APP_COLOR_LIGHT_MODE;

  const c = {
    isDarkMode,
    accent,
    sheetBg: isDarkMode ? "#1E293B" : "#FFFFFF",
    cardBg: isDarkMode ? "#0F172A" : "#F7F7F9",
    cardEdge: isDarkMode ? "#0A101E" : "#E4E4EA",
    mainText: isDarkMode ? "#F8FAFC" : "#1F2937",
    bodyText: isDarkMode ? "#CBD5E1" : "#4B5563",
    divider: isDarkMode ? "#334155" : "#E5E7EB",
    chevron: isDarkMode ? "#64748B" : "#9CA3AF",
    avatarBg: isDarkMode ? "#334155" : "#F3F4F6",
  };

  const styles = useMemo(() => createStyles(c), [isDarkMode]);

  const bgCircleColor = isDarkMode
    ? "rgba(240, 112, 127, 0.10)"
    : "rgba(197, 54, 70, 0.07)";
  const bgCircleAltColor = isDarkMode
    ? "rgba(148, 163, 184, 0.07)"
    : "rgba(197, 54, 70, 0.04)";

  // Floating circles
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

  const openMember = (member: TeamMember) => {
    setSelectedMember(member);
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 380,
      useNativeDriver: true,
    }).start();
  };

  const closeMember = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 260,
      useNativeDriver: true,
    }).start(() => setSelectedMember(null));
  };

  const handleLinkPress = (url: string) => {
    Linking.openURL(url).catch((err) =>
      console.error("Couldn't load page", err),
    );
  };

  const renderSocial = (
    icon: keyof typeof Ionicons.glyphMap,
    color: string,
    url: string,
  ) => (
    <BouncyCard
      onPress={() => handleLinkPress(url)}
      faceColor={c.cardBg}
      edgeColor={c.cardEdge}
      depth={4}
      radius={22}
      faceStyle={styles.socialFace}
    >
      <Ionicons name={icon} size={20} color={color} />
    </BouncyCard>
  );

  return (
    <View style={styles.container}>
      {/* BACKGROUND CIRCLES */}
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

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.iconButton}
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={c.mainText} />
        </TouchableOpacity>
        <View style={{ marginLeft: 14 }}>
          <Text style={styles.headerTitle}>Our Team</Text>
          <View style={styles.titleLine} />
        </View>
      </View>

      {/* MEMBER LIST */}
      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {/* HERO */}
        <LinearGradient
          colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroCircleBig} />
          <View style={styles.heroCircleSmall} />
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.heroLabel}>About AnchorAI</Text>
            <Text style={styles.heroTitle}>Meet the team</Text>
            <Text style={styles.heroMessage}>
              {teamData.length} people building a safer, more prepared
              community. Tap a card to learn more.
            </Text>
          </View>
          <View style={styles.heroIconWrap}>
            <Ionicons name="people" size={40} color="rgba(255,255,255,0.92)" />
          </View>
        </LinearGradient>

        <Text style={styles.sectionHeader}>THE PEOPLE BEHIND THE APP</Text>

        {teamData.map((member) => (
          <BouncyCard
            key={member.id}
            onPress={() => openMember(member)}
            faceColor={c.cardBg}
            edgeColor={c.cardEdge}
            depth={5}
            radius={22}
            style={{ marginBottom: 14 }}
            faceStyle={styles.memberFace}
          >
            <Image
              source={{ uri: member.imageUrl }}
              style={styles.avatar}
              resizeMode="cover"
            />
            <View style={styles.rowText}>
              <Text style={styles.name} numberOfLines={1}>
                {member.name}
              </Text>
              <View style={styles.roleBadge}>
                <Text style={styles.role}>{member.role}</Text>
              </View>
            </View>
            <View style={styles.chevronWrap}>
              <Ionicons name="chevron-forward" size={18} color={accent} />
            </View>
          </BouncyCard>
        ))}
        <View style={{ height: 120 }} />
      </ScrollView>

      {/* EXPANDED MEMBER DETAIL */}
      {selectedMember && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { opacity: fadeAnim, backgroundColor: c.sheetBg },
          ]}
        >
          {/* same background circles so the detail matches */}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <View
              style={[
                styles.pageCircle,
                styles.pageCircle1,
                { backgroundColor: bgCircleColor },
              ]}
            />
            <View
              style={[
                styles.pageCircle,
                styles.pageCircle3,
                { backgroundColor: bgCircleColor },
              ]}
            />
          </View>

          <ScrollView
            contentContainerStyle={styles.detailContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Back capsule */}
            <View style={styles.backRow}>
              <BouncyCard
                onPress={closeMember}
                faceColor={c.cardBg}
                edgeColor={c.cardEdge}
                depth={4}
                radius={20}
                faceStyle={styles.closeCapsule}
              >
                <Ionicons name="arrow-back" size={18} color={c.mainText} />
                <Text style={styles.closeCapsuleText}>Our Team</Text>
              </BouncyCard>
            </View>

            {/* Photo with gradient name overlay */}
            <View style={styles.detailImageWrap}>
              <Image
                source={{ uri: selectedMember.imageUrl }}
                style={styles.detailImage}
                resizeMode="cover"
              />
              <LinearGradient
                colors={["transparent", "rgba(0,0,0,0.75)"]}
                style={styles.detailImageOverlay}
              >
                <Text style={styles.detailName}>{selectedMember.name}</Text>
                <View style={styles.detailRoleBadge}>
                  <Text style={styles.detailRoleText}>
                    {selectedMember.role}
                  </Text>
                </View>
              </LinearGradient>
            </View>

            {/* Bio */}
            <Text style={styles.sectionHeader}>ABOUT</Text>
            <View style={styles.bioCard}>
              <Text style={styles.detailBio}>{selectedMember.bio}</Text>
            </View>

            {/* Socials */}
            {(selectedMember.socials.github ||
              selectedMember.socials.linkedin ||
              selectedMember.socials.twitter) && (
              <>
                <Text style={styles.sectionHeader}>CONNECT</Text>
                <View style={styles.socialRow}>
                  {selectedMember.socials.github &&
                    renderSocial(
                      "logo-github",
                      isDarkMode ? "#E2E8F0" : "#374151",
                      selectedMember.socials.github,
                    )}
                  {selectedMember.socials.linkedin &&
                    renderSocial(
                      "logo-linkedin",
                      "#0A85D1",
                      selectedMember.socials.linkedin,
                    )}
                  {selectedMember.socials.twitter &&
                    renderSocial(
                      "logo-twitter",
                      "#1DA1F2",
                      selectedMember.socials.twitter,
                    )}
                </View>
              </>
            )}
          </ScrollView>
        </Animated.View>
      )}
    </View>
  );
}

const createStyles = (c: {
  isDarkMode: boolean;
  accent: string;
  sheetBg: string;
  cardBg: string;
  cardEdge: string;
  mainText: string;
  bodyText: string;
  divider: string;
  chevron: string;
  avatarBg: string;
}) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.sheetBg },

    pageCircle: { position: "absolute", borderRadius: 999 },
    pageCircle1: { width: 260, height: 260, top: 120, right: -110 },
    pageCircle2: { width: 200, height: 200, top: 480, left: -90 },
    pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },

    // header
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingTop: 56,
      paddingBottom: 10,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.cardBg,
      borderWidth: 1,
      borderColor: c.divider,
      justifyContent: "center",
      alignItems: "center",
    },
    headerTitle: {
      fontFamily: "Gabarito",
      fontSize: 24,
      fontWeight: "bold",
      color: c.mainText,
    },
    titleLine: {
      width: 44,
      height: 4,
      backgroundColor: APP_COLOR,
      marginTop: 6,
      borderRadius: 2,
    },

    // list
    listContent: { paddingHorizontal: 20, paddingTop: 16 },

    heroCard: {
      borderRadius: 28,
      padding: 22,
      flexDirection: "row",
      alignItems: "center",
      overflow: "hidden",
      marginBottom: 24,
      elevation: 6,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: c.isDarkMode ? 0.35 : 0.3,
      shadowRadius: 14,
    },
    heroCircleBig: {
      position: "absolute",
      width: 200,
      height: 200,
      borderRadius: 100,
      backgroundColor: "rgba(255,255,255,0.10)",
      top: -70,
      right: -50,
    },
    heroCircleSmall: {
      position: "absolute",
      width: 70,
      height: 70,
      borderRadius: 35,
      backgroundColor: "rgba(255,255,255,0.08)",
      bottom: -20,
      left: 90,
    },
    heroLabel: {
      fontFamily: "Gabarito",
      color: "rgba(255,255,255,0.85)",
      fontSize: 13,
      fontWeight: "600",
    },
    heroTitle: {
      fontFamily: "Gabarito",
      color: "#FFFFFF",
      fontSize: 22,
      fontWeight: "800",
      letterSpacing: -0.3,
      marginTop: 4,
      marginBottom: 6,
    },
    heroMessage: {
      fontFamily: "Gabarito",
      color: "rgba(255,255,255,0.92)",
      fontSize: 12.5,
      lineHeight: 17,
    },
    heroIconWrap: {
      width: 76,
      height: 76,
      borderRadius: 24,
      backgroundColor: "rgba(255,255,255,0.14)",
      justifyContent: "center",
      alignItems: "center",
    },

    sectionHeader: {
      fontFamily: "Gabarito",
      fontSize: 12,
      fontWeight: "bold",
      color: "#9CA3AF",
      letterSpacing: 1,
      marginBottom: 12,
      marginLeft: 6,
    },

    // member card
    memberFace: {
      flexDirection: "row",
      alignItems: "center",
      padding: 14,
    },
    avatar: {
      width: 78,
      height: 96,
      borderRadius: 18,
      borderWidth: 2.5,
      borderColor: c.accent,
      backgroundColor: c.avatarBg,
    },
    rowText: { flex: 1, marginLeft: 16, justifyContent: "center" },
    name: {
      fontFamily: "Gabarito",
      fontSize: 17,
      fontWeight: "800",
      color: c.mainText,
      marginBottom: 8,
      letterSpacing: -0.2,
    },
    roleBadge: {
      alignSelf: "flex-start",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 10,
      backgroundColor: c.isDarkMode
        ? "rgba(249,115,137,0.14)"
        : "rgba(222,74,91,0.10)",
    },
    role: {
      fontFamily: "Gabarito",
      fontSize: 12.5,
      fontWeight: "700",
      color: c.accent,
    },
    chevronWrap: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: c.isDarkMode
        ? "rgba(249,115,137,0.14)"
        : "rgba(222,74,91,0.10)",
      justifyContent: "center",
      alignItems: "center",
      marginLeft: 8,
    },

    // detail
    detailContent: {
      paddingHorizontal: 20,
      paddingTop: 56,
      paddingBottom: 140,
    },
    backRow: { alignItems: "flex-start", marginBottom: 16 },
    closeCapsule: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 9,
      paddingHorizontal: 16,
    },
    closeCapsuleText: {
      fontFamily: "Gabarito",
      fontSize: 14,
      fontWeight: "700",
      color: c.mainText,
      marginLeft: 6,
    },
    detailImageWrap: {
      height: SCREEN_HEIGHT * 0.4,
      borderRadius: 28,
      overflow: "hidden",
      borderWidth: 3,
      borderColor: c.accent,
      marginBottom: 24,
      backgroundColor: c.avatarBg,
    },
    detailImage: { width: "100%", height: "100%" },
    detailImageOverlay: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: 20,
      paddingTop: 50,
      paddingBottom: 18,
    },
    detailName: {
      fontFamily: "Gabarito",
      fontSize: 26,
      fontWeight: "800",
      color: "#FFFFFF",
      letterSpacing: -0.3,
      marginBottom: 8,
    },
    detailRoleBadge: {
      alignSelf: "flex-start",
      backgroundColor: APP_COLOR,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 12,
    },
    detailRoleText: {
      fontFamily: "Gabarito",
      fontSize: 13,
      fontWeight: "700",
      color: "#FFFFFF",
    },
    bioCard: {
      backgroundColor: c.cardBg,
      borderRadius: 16,
      padding: 18,
      marginBottom: 24,
    },
    detailBio: {
      fontFamily: "Gabarito",
      fontSize: 14.5,
      lineHeight: 22,
      color: c.bodyText,
    },
    socialRow: { flexDirection: "row", gap: 14 },
    socialFace: {
      width: 48,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
    },
  });
