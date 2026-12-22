import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  OAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import { router } from "expo-router";
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import * as Google from "expo-auth-session/providers/google";
import { auth } from "../../../firebaseConfig";
import { useAppTheme } from "../../theme/AppTheme";
import { BrandLockup } from "../IntroFlow";

type AuthMode = "login" | "signup";
function authMessage(code: string | undefined) {
  switch (code) {
    case "auth/invalid-email": return "Enter a valid email address.";
    case "auth/user-disabled": return "This account is disabled. Contact support for help.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential": return "Email or password is incorrect.";
    case "auth/email-already-in-use": return "An account with this email already exists. Sign in instead.";
    case "auth/weak-password": return "Choose a stronger password and try again.";
    case "auth/network-request-failed": return "Could not connect. Check your internet and try again.";
    case "auth/operation-not-allowed": return "Email and password sign-in is not enabled in Firebase yet.";
    case "auth/too-many-requests": return "Too many attempts. Wait a moment and try again.";
    default: return "We couldn’t complete that request. Please try again.";
  }
}

export function AuthScreen({ mode }: { mode: AuthMode }) {
  const { colors: c } = useAppTheme();
  const isSignup = mode === "signup";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [, , promptGoogle] = Google.useIdTokenAuthRequest({
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    clientId: "not-configured",
    selectAccount: true,
  });

  useEffect(() => {
    if (Platform.OS === "ios") {
      AppleAuthentication.isAvailableAsync().then(setAppleAvailable).catch(() => setAppleAvailable(false));
    }
  }, []);

  const finishSocialSignIn = async () => {
    router.replace("/home" as any);
  };

  const signInGoogle = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (Platform.OS === "web") {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
      } else {
        const clientId = Platform.OS === "ios"
          ? process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
          : process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
        if (!clientId) throw new Error("Google sign-in needs the platform OAuth client ID in the app environment.");
        const result = await promptGoogle();
        if (result.type === "cancel" || result.type === "dismiss") return;
        const idToken = result.type === "success" ? result.params.id_token : undefined;
        if (!idToken) throw new Error("Google did not return an ID token.");
        await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
      }
      await finishSocialSignIn();
    } catch (socialError) {
      if (socialError instanceof Error && socialError.message.includes("platform OAuth client ID")) {
        setError("Google sign-in needs its iOS or Android OAuth client ID configured.");
        return;
      }
      const code = socialError && typeof socialError === "object" && "code" in socialError ? socialError.code : undefined;
      setError(authMessage(typeof code === "string" ? code : undefined));
    } finally {
      setBusy(false);
    }
  };

  const signInApple = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const rawNonce = Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
      const appleCredential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        nonce: hashedNonce,
      });
      if (!appleCredential.identityToken) throw new Error("Apple did not return an identity token.");
      const provider = new OAuthProvider("apple.com");
      const firebaseCredential = provider.credential({ idToken: appleCredential.identityToken, rawNonce });
      await signInWithCredential(auth, firebaseCredential);
      await finishSocialSignIn();
    } catch (socialError) {
      const code = socialError && typeof socialError === "object" && "code" in socialError ? socialError.code : undefined;
      if (code === "ERR_REQUEST_CANCELED") return;
      setError(authMessage(typeof code === "string" ? code : undefined));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password || (isSignup && fullName.trim().length < 2)) {
      setError(isSignup ? "Add your name, email and password to continue." : "Enter your email and password to continue.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (isSignup) {
        const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(credential.user, { displayName: fullName.trim() });
        try {
          await sendEmailVerification(credential.user);
        } catch {
          // A mail delivery problem should not discard the successfully created account.
        }
        router.replace("/home" as any);
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        router.replace("/home" as any);
      }
    } catch (authError) {
      const code = authError && typeof authError === "object" && "code" in authError ? authError.code : undefined;
      setError(authMessage(typeof code === "string" ? code : undefined));
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Enter your email address first, then choose Forgot password.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setNotice("If an account matches that email, a password reset link is on its way.");
    } catch (authError) {
      const code = authError && typeof authError === "object" && "code" in authError ? authError.code : undefined;
      setError(authMessage(typeof code === "string" ? code : undefined));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.top}>
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}>
            <Text style={[styles.backArrow, { color: c.text }]}>‹</Text>
          </Pressable>
          <View style={styles.back} />
        </View>
        <View style={styles.heading}>
          <BrandLockup compact />
          <Text style={[styles.title, { color: c.text }]}>{isSignup ? "Create Account" : "Welcome Back"}</Text>
          <Text style={[styles.subtitle, { color: c.muted }]}>{isSignup ? "Start your journey with PrepMate." : "Sign in to continue your interview practice."}</Text>
        </View>

        {isSignup && <Field label="Full Name" icon="♙" value={fullName} onChangeText={setFullName} placeholder="Full Name" autoCapitalize="words" textContentType="name" colors={c} />}
        <Field label="Email Address" icon="✉" value={email} onChangeText={setEmail} placeholder="Email Address" autoCapitalize="none" keyboardType="email-address" textContentType="emailAddress" autoComplete="email" colors={c} />
        <View style={styles.passwordLabel}>
          {!isSignup && <Pressable disabled={busy} onPress={() => { void resetPassword(); }} accessibilityRole="button"><Text style={[styles.forgot, { color: c.accent }]}>Forgot Password?</Text></Pressable>}
        </View>
        <View style={[styles.passwordWrap, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.fieldIcon, { color: c.muted }]}>♙</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor={c.muted}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            textContentType={isSignup ? "newPassword" : "password"}
            autoComplete={isSignup ? "new-password" : "current-password"}
            returnKeyType="go"
            onSubmitEditing={() => { void submit(); }}
            accessibilityLabel="Password"
            style={[styles.passwordInput, { color: c.text }]}
          />
          <Pressable onPress={() => setShowPassword(!showPassword)} accessibilityRole="button" accessibilityLabel={showPassword ? "Hide password" : "Show password"} style={styles.showButton}>
            <Text style={[styles.showText, { color: c.muted }]}>{showPassword ? "Hide" : "Show"}</Text>
          </Pressable>
        </View>

        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {notice ? <Text accessibilityRole="text" style={[styles.notice, { color: c.success }]}>{notice}</Text> : null}
        <Pressable disabled={busy} onPress={() => { void submit(); }} accessibilityRole="button" style={[styles.submit, { backgroundColor: c.accent, opacity: busy ? 0.65 : 1 }]}>
          <Text style={styles.submitText}>{busy ? "Please wait…" : isSignup ? "Sign Up" : "Sign In"}</Text>
          {!busy && <Text style={styles.submitArrow}>→</Text>}
        </Pressable>
        <View style={styles.socialDivider}><View style={[styles.dividerLine, { backgroundColor: c.border }]} /><Text style={[styles.dividerText, { color: c.muted }]}>or continue with</Text><View style={[styles.dividerLine, { backgroundColor: c.border }]} /></View>
        <View style={styles.socialRow}>
          <Pressable disabled={busy} onPress={() => { void signInGoogle(); }} accessibilityRole="button" accessibilityLabel="Continue with Google" style={[styles.socialButton, { backgroundColor: c.surface, borderColor: c.border, opacity: busy ? 0.6 : 1 }]}>
            <Text style={styles.googleMark}>G</Text><Text style={[styles.socialText, { color: c.text }]}>Google</Text>
          </Pressable>
          {appleAvailable && <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={13}
            style={styles.appleButton}
            onPress={() => { if (!busy) void signInApple(); }}
          />}
        </View>
        {isSignup && <Text style={[styles.legal, { color: c.muted }]}>By creating an account, you agree to our Terms of Use and Privacy Policy.</Text>}
        <View style={styles.switchRow}>
          <Text style={[styles.switchCopy, { color: c.muted }]}>{isSignup ? "Already have an account?" : "Don’t have an account?"}</Text>
          <Pressable onPress={() => router.replace(isSignup ? "/login" as any : "/signup" as any)} accessibilityRole="button">
            <Text style={[styles.switchLink, { color: c.accent }]}>{isSignup ? "Sign in" : "Sign up"}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type FieldColors = { text: string; muted: string; surface: string; border: string };
function Field({ label, icon, value, onChangeText, placeholder, autoCapitalize, keyboardType, textContentType, autoComplete, colors }: {
  label: string; icon: string; value: string; onChangeText: (text: string) => void; placeholder: string;
  autoCapitalize?: "none" | "sentences" | "words" | "characters"; keyboardType?: "default" | "email-address";
  textContentType?: "name" | "emailAddress"; autoComplete?: "email"; colors: FieldColors;
}) {
  return (
    <View style={[styles.fieldWrap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.fieldIcon, { color: colors.muted }]}>{icon}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} autoCapitalize={autoCapitalize} keyboardType={keyboardType} textContentType={textContentType} autoComplete={autoComplete} accessibilityLabel={label} style={[styles.input, { color: colors.text }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 3, paddingBottom: 16 },
  top: { height: 35, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back: { width: 40, height: 40, alignItems: "flex-start", justifyContent: "center" },
  backArrow: { fontSize: 34, lineHeight: 38, marginTop: -2 },
  topLabel: { fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  heading: { marginTop: 0, marginBottom: 12, alignItems: "center" },
  title: { fontSize: 23, fontWeight: "700", letterSpacing: -0.5, marginTop: 11 },
  subtitle: { fontSize: 11, lineHeight: 16, marginTop: 3, textAlign: "center" },
  input: { flex: 1, minHeight: 40, paddingHorizontal: 0, fontSize: 12 },
  fieldWrap: { minHeight: 42, borderWidth: 1, borderRadius: 11, flexDirection: "row", alignItems: "center", paddingHorizontal: 10, marginTop: 7 },
  fieldIcon: { width: 21, fontSize: 14, textAlign: "center", marginRight: 5 },
  passwordLabel: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", marginTop: 3, minHeight: 18 },
  forgot: { fontSize: 10, fontWeight: "600", paddingVertical: 2 },
  passwordWrap: { minHeight: 42, borderWidth: 1, borderRadius: 11, flexDirection: "row", alignItems: "center", paddingLeft: 10, marginTop: 7 },
  passwordInput: { flex: 1, minHeight: 40, paddingVertical: 8, fontSize: 12 },
  showButton: { minWidth: 42, minHeight: 40, alignItems: "center", justifyContent: "center" },
  showText: { fontSize: 11, fontWeight: "600" },
  error: { color: "#FF858A", fontSize: 12, lineHeight: 18, marginTop: 12 },
  notice: { fontSize: 12, lineHeight: 18, marginTop: 12 },
  submit: { minHeight: 42, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, marginTop: 12 },
  submitText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  submitArrow: { color: "#FFFFFF", fontSize: 16, marginTop: -1 },
  socialDivider: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  dividerLine: { height: StyleSheet.hairlineWidth, flex: 1 }, dividerText: { fontSize: 9 },
  socialRow: { flexDirection: "row", gap: 9, marginTop: 9 },
  socialButton: { minHeight: 40, flex: 1, borderWidth: 1, borderRadius: 11, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  googleMark: { color: "#4285F4", fontWeight: "800", fontSize: 17 }, socialText: { fontSize: 12, fontWeight: "600" },
  appleButton: { minHeight: 40, flex: 1 },
  legal: { fontSize: 9, lineHeight: 14, textAlign: "center", marginTop: 9 },
  switchRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 5, marginTop: 13 },
  switchCopy: { fontSize: 12 },
  switchLink: { fontSize: 12, fontWeight: "700", paddingVertical: 5 },
});
