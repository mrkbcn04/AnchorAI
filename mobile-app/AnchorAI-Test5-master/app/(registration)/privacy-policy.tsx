// account-privacy-policy.tsx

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

// Import the theme context for Dark Mode support


const APP_COLOR = "#DE4A5B";

export default function AccountPrivacyPolicyScreen() { 
    
  const bgColor = "#F9FAFB";
  const cardBgColor = "#FFFFFF";
  const textColor = "#1F2937";
  const subTextColor = "#6B7280";
  const borderColor = "#E5E7EB";

  // Reusable Bullet Point Component (TypeScript definition)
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
            Privacy Policy
          </Text>
          <Text style={styles.lastUpdated}>Effective Date: July 10, 2026</Text>
        </View>

        {/* Content Clauses - Modern Card UI */}

        {/* Clause 1 */}
        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            1. Information We Collect
          </Text>

          <Text style={[styles.subTitle, { color: textColor }]}>
            Account Information
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            When you register for an AnchorAI account, we collect the following
            information:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>Full Name</BulletPoint>
            <BulletPoint>Date of Birth</BulletPoint>
            <BulletPoint>Email Address</BulletPoint>
            <BulletPoint>Password (stored in encrypted form)</BulletPoint>
            <BulletPoint>
              Barangay within San Jose Del Monte, Bulacan
            </BulletPoint>
          </View>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            This information is used to create and manage your account.
          </Text>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Device Permissions
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            To provide its core features, AnchorAI may request permission to
            access your device's:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>
              Camera (for AI hazard scanning and user contributions)
            </BulletPoint>
            <BulletPoint>
              Location (for generating evacuation routes)
            </BulletPoint>
            <BulletPoint>
              Notifications (for OTP verification, application updates, and
              To-Go Bag reminders)
            </BulletPoint>
            <BulletPoint>
              File Access (for saving and downloading reports)
            </BulletPoint>
            <BulletPoint>
              Phone (for device-related functionality, if applicable)
            </BulletPoint>
          </View>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            You may manage these permissions at any time through your device
            settings.
          </Text>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Location Data
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI accesses your device's current location only when
            generating evacuation routes or providing location-based emergency
            services. Your location is not continuously tracked while using the
            application.
          </Text>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            User Contributions
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            If you voluntarily participate in the User Contribution feature, we
            collect the hazard photos you submit to improve the application's AI
            model.
          </Text>
        </View>

        {/* Clause 2 */}
        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            2. How We Use Your Information
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            Your information is used solely to provide and improve AnchorAI's
            services.
          </Text>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Service Delivery
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            We use your information to:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>Create and manage your account.</BulletPoint>
            <BulletPoint>Generate AI-based hazard assessments.</BulletPoint>
            <BulletPoint>
              Provide emergency preparedness information.
            </BulletPoint>
            <BulletPoint>
              Generate evacuation routes to nearby evacuation centers.
            </BulletPoint>
            <BulletPoint>
              Store your saved assessments, evacuation routes, and To-Go Bag
              information.
            </BulletPoint>
          </View>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            System Improvement
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            Photos voluntarily contributed by users undergo an administrator
            validation process before being included in the training dataset.
            Validated images are used solely to improve the accuracy,
            reliability, and performance of AnchorAI's AI hazard detection
            system.
          </Text>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Account Security
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            Your registered email address is used to:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>Send One-Time Passwords (OTP)</BulletPoint>
            <BulletPoint>Verify new accounts</BulletPoint>
            <BulletPoint>Reset forgotten passwords</BulletPoint>
            <BulletPoint>
              Support optional Two-Factor Authentication (2FA), if enabled
            </BulletPoint>
          </View>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Notifications
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI may send notifications regarding:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>Expiring To-Go Bag items</BulletPoint>
            <BulletPoint>Application updates</BulletPoint>
            <BulletPoint>Community post approval or rejection</BulletPoint>
            <BulletPoint>Account-related security events</BulletPoint>
          </View>        </View>

        {/* Clause 3 */}
        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            3. Data Protection and Privacy Compliance
          </Text>

          <Text style={[styles.subTitle, { color: textColor }]}>
            Legal Compliance
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI complies with the Data Privacy Act of 2012 (Republic Act
            No. 10173) and implements reasonable administrative, technical, and
            organizational safeguards to protect your personal information.
          </Text>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Personally Identifiable Information (PII)
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            To protect user privacy, submitted photos containing personally
            identifiable information (PII), including but not limited to:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>Human faces</BulletPoint>
            <BulletPoint>Vehicle license plates</BulletPoint>
            <BulletPoint>Government-issued identification</BulletPoint>
            <BulletPoint>Other sensitive personal information</BulletPoint>
          </View>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            will be rejected during the validation process and will not be
            stored in the application's AI dataset.
          </Text>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Data Security
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI implements appropriate security measures to protect user
            information against unauthorized access, alteration, disclosure, or
            destruction.
          </Text>
        </View>

        {/* Clause 4 */}
        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            4. User Rights and Controls
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            As an AnchorAI user, you have the right to:
          </Text>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Manage Your Information
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            You may:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>View your account information.</BulletPoint>
            <BulletPoint>Update your profile information.</BulletPoint>
            <BulletPoint>Configure notification preferences.</BulletPoint>
            <BulletPoint>
              Manage camera and location permissions through your device
              settings.
            </BulletPoint>
          </View>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Manage Your Data
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            You may:
          </Text>
          <View style={styles.listContainer}>
            <BulletPoint>View saved Hazard Assessment Results.</BulletPoint>
            <BulletPoint>Delete saved Hazard Assessment Results.</BulletPoint>
            <BulletPoint>
              View, save, download, and delete Evacuation Route Maps.
            </BulletPoint>
            <BulletPoint>Add, edit, and remove To-Go Bag items.</BulletPoint>
          </View>

          <Text style={[styles.subTitle, { color: textColor, marginTop: 15 }]}>
            Delete Your Account
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            You may permanently delete your AnchorAI account through the Delete
            My Account option in the Profile section. Once your account deletion
            request is confirmed, the process cannot be undone.
          </Text>
        </View>

        {/* Clause 5 */}
        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            5. Data Retention
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI retains your personal information only for as long as
            necessary to provide the application's services and comply with
            applicable legal requirements.
          </Text>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            Guest Mode data is stored only during the active session and is
            automatically deleted when the application is closed.
          </Text>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            Validated user-contributed photos accepted into the AI dataset may
            be retained permanently to improve future versions of the AI model,
            as described in the Data Contribution Agreement.
          </Text>
        </View>

        {/* Clause 6 */}
        <View
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            6. Changes to This Privacy Policy
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            AnchorAI may update this Privacy Policy from time to time to reflect
            improvements to the application, changes in legal requirements, or
            enhancements to our privacy practices.
          </Text>
          <Text
            style={[styles.clauseBody, { color: subTextColor, marginTop: 10 }]}
          >
            Users will be notified of significant changes through the
            application. Continued use of AnchorAI after such updates
            constitutes acceptance of the revised Privacy Policy.
          </Text>
        </View>

        {/* Clause 7 */}
        <View
          style={[
            styles.card,
            { backgroundColor: cardBgColor, borderColor, marginBottom: 40 },
          ]}
        >
          <Text style={[styles.clauseTitle, { color: textColor }]}>
            7. Contact Us
          </Text>
          <Text style={[styles.clauseBody, { color: subTextColor }]}>
            If you have questions, concerns, or requests regarding this Privacy
            Policy or the handling of your personal information, you may contact
            us at:
          </Text>
          <Text
            style={[
              styles.clauseBody,
              { color: textColor, fontWeight: "bold", marginTop: 10 },
            ]}
          >
            Email: support@anchorai.site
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
