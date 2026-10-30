// AccountTermsOfServiceScreen.tsx

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const APP_COLOR = "#DE4A5B";

export default function AccountTermsOfServiceScreen() {
  // Extract dark mode state
  // Define static colors for light theme
  const bgColor = "#F9FAFB";
  const cardBgColor = "#FFFFFF";
  const textColor = "#1F2937";
  const subTextColor = "#6B7280";
  const borderColor = "#E5E7EB";

  // Reusable Bullet Point Component (Now with TypeScript definitions!)
  const BulletPoint = ({ children }: { children: React.ReactNode }) => (
    <View style={styles.bulletRow}>
      <Text style={[styles.bullet, { color: textColor }]}>{"\u2022"}</Text>
      <Text style={[styles.bulletText, { color: subTextColor }]}>
        {children}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bgColor }]}>
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Header and Back Button */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={APP_COLOR} />
          </TouchableOpacity>
          <Text style={styles.agreementLabel}>AGREEMENT</Text>
          <Text style={[styles.title, { color: textColor }]}>
            Terms of Service
          </Text>
          <Text style={styles.lastUpdated}>Effective Date: July 10, 2026</Text>
        </View>

        {/* Content Clauses - Modern Card UI */}

        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            1. Acceptance of Terms
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            By creating an account, accessing, or using AnchorAI, you
            acknowledge that you have read, understood, and agreed to be bound
            by these Terms and Conditions, the Privacy Policy, and any other
            applicable agreements within the application.
          </Text>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            If you do not agree to these Terms and Conditions, you must not use
            AnchorAI.
          </Text>
        </View>

        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            2. Service Description
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI is an AI-powered mobile application designed to assist
            residents of San Jose Del Monte, Bulacan in improving building
            safety and emergency preparedness. The application provides AI-based
            hazard detection, emergency preparedness information, evacuation
            route guidance, emergency To-Go Bag management, and a community
            platform for sharing safety-related information.
          </Text>
        </View>

        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            3. Application Limitations
          </Text>

          <Text style={[styles.subTitle, { color: textColor }]}>
            Hazard Detection
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            The AI Hazard Scanner is trained to detect only the following
            hazards:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>Structural cracks</BulletPoint>
            <BulletPoint>Exposed steel beams</BulletPoint>
            <BulletPoint>Exposed rebars</BulletPoint>
            <BulletPoint>Exposed electrical wires</BulletPoint>
            <BulletPoint>Damaged electrical outlets</BulletPoint>
          </View>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            The system cannot detect hazards outside of its trained dataset and
            should not be relied upon as the sole basis for safety decisions.
          </Text>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            AI Assessment Disclaimer
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            Hazard assessment results are generated using artificial
            intelligence and are intended to provide guidance only. While
            AnchorAI strives to provide accurate assessments, results may be
            affected by factors such as poor lighting, image quality, camera
            limitations, or environmental conditions.
          </Text>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            AnchorAI is not a substitute for inspections conducted by licensed
            engineers, electricians, emergency responders, or other qualified
            professionals.
          </Text>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Device Requirements
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            For optimal performance, your device should meet the following
            minimum requirements:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>Android 9.0 or later</BulletPoint>
            <BulletPoint>At least 4 GB RAM</BulletPoint>
            <BulletPoint>8 MP camera or higher</BulletPoint>
            <BulletPoint>Minimum of 500 MB available storage</BulletPoint>
            <BulletPoint>
              Stable internet connection for online features
            </BulletPoint>
          </View>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Storage Limits
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            To maintain optimal application performance, the following storage
            limits apply:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>Up to 20 Saved Hazard Assessment Results</BulletPoint>
            <BulletPoint>Up to 20 Saved Evacuation Route Maps</BulletPoint>
            <BulletPoint>Up to 500 To-Go Bag items</BulletPoint>
          </View>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            The application will notify you when these storage limits have been
            reached.
          </Text>
        </View>

        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            4. User Contributions
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            Before using the User Contribution feature, you must accept the Data
            Contribution Agreement. By submitting photos, you agree that:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>
              All submitted photos will undergo administrator review before
              acceptance.
            </BulletPoint>
            <BulletPoint>
              Only validated photos may be permanently stored in the
              application's dataset.
            </BulletPoint>
            <BulletPoint>
              Photos containing personally identifiable information (PII),
              including faces, license plates, or other private information,
              will be rejected.
            </BulletPoint>
            <BulletPoint>
              Accepted photos may be used solely to improve the accuracy and
              performance of AnchorAI's AI hazard detection model.
            </BulletPoint>
          </View>
        </View>

        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            5. Community Guidelines
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            To maintain a safe and informative community, users agree not to
            post content that:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>
              Contains offensive, abusive, hateful, or vulgar language.
            </BulletPoint>
            <BulletPoint>
              Includes false or misleading safety information.
            </BulletPoint>
            <BulletPoint>Promotes illegal or harmful activities.</BulletPoint>
            <BulletPoint>Violates another person's privacy.</BulletPoint>
            <BulletPoint>
              Is unrelated to building safety or emergency preparedness.
            </BulletPoint>
            <BulletPoint>
              Contains spam, advertisements, or duplicate submissions.
            </BulletPoint>
          </View>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            All community posts are reviewed by AnchorAI administrators before
            they become publicly visible. AnchorAI reserves the right to reject
            or remove content that violates these guidelines.
          </Text>
        </View>

        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            6. Account Security and Guest Access
          </Text>
          <Text style={[styles.subTitle, { color: textColor }]}>
            User Responsibility
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            You are responsible for maintaining the confidentiality of your
            account credentials and for all activities that occur under your
            account. If you believe your account has been compromised, you
            should immediately change your password or contact the AnchorAI
            support team.
          </Text>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Guest Mode
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            Guest Mode allows users to access selected features without creating
            an account. Data generated during Guest Mode is stored only for the
            current session and is automatically deleted once the application
            session ends.
          </Text>
        </View>

        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            7. Privacy and Data Protection
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI complies with the Data Privacy Act of 2012 (Republic Act
            No. 10173). Personal information is collected, processed, stored,
            and protected in accordance with the application's Privacy Policy.
          </Text>
        </View>

        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            8. Updates to the Terms and Conditions
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI may modify these Terms and Conditions from time to time to
            improve the application's services, enhance security, or comply with
            applicable laws and regulations.
          </Text>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            Users will be notified of significant updates. Continued use of the
            application after such updates constitutes acceptance of the revised
            Terms and Conditions.
          </Text>
        </View>

        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            9. Limitation of Liability
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI is designed to assist users in identifying potential
            building hazards and improving emergency preparedness.
          </Text>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            The developers shall not be held liable for any injury, property
            damage, financial loss, or other consequences resulting from
            reliance solely on AI-generated assessments, evacuation routes, or
            community-submitted information. Users are encouraged to seek
            assistance from licensed professionals and local emergency
            authorities whenever necessary.
          </Text>
        </View>

        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            10. Termination of Access
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI reserves the right to suspend or terminate user accounts
            that violate these Terms and Conditions, misuse the application,
            submit prohibited content, or engage in activities that compromise
            the safety, security, or integrity of the platform.
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: cardBgColor, borderColor, marginBottom: 40 },
          ]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            11. Availability of Service
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI aims to provide continuous and reliable service; however,
            the application may occasionally be unavailable due to maintenance,
            software updates, technical issues, or circumstances beyond the
            developers' control. The developers do not guarantee uninterrupted
            or error-free access to all features at all times.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 140,
    paddingTop: 30,
  },
  header: {
    marginBottom: 24,
  },
  backButton: {
    marginBottom: 16,
    alignSelf: "flex-start",
  },
  agreementLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#9CA3AF",
    letterSpacing: 1,
    marginBottom: 6,
  },
  title: {
    fontSize: 32,
    fontWeight: "900",
    marginBottom: 6,
  },
  lastUpdated: {
    fontSize: 14,
    color: "#9CA3AF",
    fontWeight: "500",
  },
  card: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  clauseTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  subTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 8,
    marginBottom: 8,
  },
  clauseBody: {
    fontSize: 15,
    lineHeight: 24,
  },
  listContainer: {
    marginTop: 8,
    marginLeft: 4,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 6,
  },
  bullet: {
    fontSize: 16,
    marginRight: 8,
    marginTop: 2,
  },
  bulletText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 24,
  },
});
