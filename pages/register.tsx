import React, { useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { z } from "zod";
import { Eye, EyeOff, Mail, Lock, User, Sparkles, Star, ArrowRight, Calendar } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Label } from "../components/Label";
import { useForm, Form } from "../components/Form";
// AppLayout is now handled by _app.tsx
import styles from "./register.module.css";
import { useAuth } from '../helpers/useAuth';
import supabase from '../utils/supabase/client';
import { useEffect } from "react";

const registerSchema = z.object({
  displayName: z.string().min(2, "Display name must be at least 2 characters"),
  username: z.string().min(3, "Username must be at least 3 characters").regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  acceptTerms: z.boolean().refine(val => val === true, "You must accept the terms and conditions"),
  profession: z.array(z.enum(["Influencer", "Brand", "Content Creator", "Artist", "Musician", "None"])).min(1, "Select at least one profession"),
  is18ContentCreator: z.enum(["Yes", "No"], { required_error: "Please select an option" }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegisterFormData = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showEmailConfirmationNotice, setShowEmailConfirmationNotice] = useState(false);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [usernameStatus, setUsernameStatus] = useState<{ checking: boolean; available: boolean | null; message: string }>({
    checking: false,
    available: null,
    message: ''
  });

  const form = useForm({
    schema: registerSchema,
    defaultValues: {
      displayName: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      dateOfBirth: "",
      acceptTerms: false,
      profession: [],
      is18ContentCreator: undefined,
    },
  });

  const authContext = useAuth();
  const { signUp, signInWithGoogle, error: authError, isLoading: authLoading } = authContext || {};

  // Capture referral code from URL
  useEffect(() => {
    const { ref } = router.query;
    if (ref && typeof ref === 'string') {
      setReferralCode(ref);
    }
  }, [router.query]);

  // Username validation with debouncing
  useEffect(() => {
    const username = form.values.username;
    
    // Don't validate if username is empty or too short
    if (!username || username.length < 3) {
      setUsernameStatus({ checking: false, available: null, message: '' });
      return;
    }

    // Set checking state
    setUsernameStatus(prev => ({ ...prev, checking: true }));

    // Debounce the API call
    const timeoutId = setTimeout(async () => {
      try {
        // Check if username exists in profiles table
        const { data: existingUser, error } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', username)
          .single();

        if (error && error.code === 'PGRST116') {
          // No user found with this username
          setUsernameStatus({
            checking: false,
            available: true,
            message: 'Username is available'
          });
        } else if (existingUser) {
          setUsernameStatus({
            checking: false,
            available: false,
            message: 'Username is already taken'
          });
        } else {
          setUsernameStatus({
            checking: false,
            available: true,
            message: 'Username is available'
          });
        }
      } catch (error) {
        setUsernameStatus({
          checking: false,
          available: false,
          message: 'Error checking username availability'
        });
      }
    }, 500); // 500ms delay

    return () => clearTimeout(timeoutId);
  }, [form.values.username]);

  const handleSubmit = async (data: RegisterFormData) => {
    console.log('[REGISTER] Form submitted:', data);
    
    // Check if username is available before submitting
    if (usernameStatus.available === false) {
      form.setFieldError("username", "Username is already taken. Please choose a different username.");
      return;
    }
    
    setIsLoading(true);
    try {
      if (!signUp) {
        throw new Error('Authentication service is not available');
      }
      const { data: signUpData, error: signUpError } = await signUp(data.email, data.password);
      console.log('[REGISTER] signUp() response:', { signUpData, signUpError });
      if (!signUpError && signUpData?.user) {
        // Save extra fields to localStorage
        localStorage.setItem('pendingProfile', JSON.stringify({
          display_name: data.displayName,
          profession: data.profession,
          is_18_content_creator: data.is18ContentCreator === 'Yes',
        }));
        
        // Process referral code if present
        if (referralCode) {
          try {
            const response = await fetch('/api/referrals/process', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                referral_code: referralCode,
                user_id: signUpData.user.id
              })
            });
            
            if (response.ok) {
              console.log('[REGISTER] Referral processed successfully');
            } else {
              console.log('[REGISTER] Referral processing failed:', await response.text());
            }
          } catch (error) {
            console.log('[REGISTER] Error processing referral:', error);
          }
        }
        
        console.log('[REGISTER] Success! Redirecting to /feed');
        router.push('/feed'); // Redirect immediately since user is logged in
      } else {
        console.log('[REGISTER] Failure:', signUpError, signUpData);
        form.setFieldError("email", signUpError?.message || "Registration failed. Please try again.");
      }
    } catch (error) {
      console.log('[REGISTER] Exception:', error);
      form.setFieldError("email", "Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setGoogleLoading(true);
    try {
      if (!signInWithGoogle) {
        throw new Error('Google authentication is not available');
      }
      const { error } = await signInWithGoogle();
      if (error) {
        console.error('Google sign-up error:', error);
        form.setFieldError("email", error.message || "Google sign-up failed");
      }
      // Note: Success redirect is handled by the auth callback
    } catch (error) {
      console.error('Google sign-up exception:', error);
      form.setFieldError("email", "Google sign-up failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  // Calculate age for validation
  const calculateAge = (dateOfBirth: string) => {
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const isMinorAge = form.values.dateOfBirth ? calculateAge(form.values.dateOfBirth) < 18 : false;

  return (
    <>
      <Head>
        <title>Register - Tip</title>
        <meta name="description" content="Create your Tip account and start earning from your creativity" />
      </Head>
      <div className={styles.container}>
        <div className={styles.background}>
          <div className={styles.blob1}></div>
          <div className={styles.blob2}></div>
          <div className={styles.blob3}></div>
          <div className={styles.blob4}></div>
        </div>
        
        <div className={styles.content}>
          <div className={styles.registerCard}>
            <div className={styles.header}>
              <div className={styles.logoSection}>
                <div className={styles.logoContainer}>
                  <Star className={styles.logoIcon} />
                  <h1 className={styles.logoText}>Join the Movement</h1>
                </div>
                <p className={styles.subtitle}>
                  Ready to turn your creativity into income? Let's create something amazing together! 🚀
                </p>
                {referralCode && (
                  <div className={styles.referralNotice}>
                    <Sparkles size={16} />
                    <span>You've been invited! You'll receive bonus rubies when you sign up.</span>
                  </div>
                )}
              </div>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className={styles.formContent}>
                <div className={styles.fieldRow}>
                  <div className={styles.fieldGroup}>
                    <Label htmlFor="displayName" className={styles.label}>
                      <Sparkles size={16} />
                      Display Name
                    </Label>
                    <div className={styles.inputWrapper}>
                      <Input
                        id="displayName"
                        type="text"
                        placeholder="Your awesome name"
                        value={form.values.displayName}
                        onChange={(e) =>
                          form.setValues((prev) => ({ ...prev, displayName: e.target.value }))
                        }
                        onBlur={() => form.validateField("displayName")}
                        className={styles.input}
                      />
                    </div>
                    {form.errors.displayName && typeof form.errors.displayName === "string" && (
                      <span className={styles.error}>{form.errors.displayName}</span>
                    )}
                  </div>

                  <div className={styles.fieldGroup}>
                    <Label htmlFor="username" className={styles.label}>
                      <User size={16} />
                      Username
                    </Label>
                    <div className={styles.inputWrapper}>
                      <Input
                        id="username"
                        type="text"
                        placeholder="@your_username"
                        value={form.values.username}
                        onChange={(e) =>
                          form.setValues((prev) => ({ ...prev, username: e.target.value }))
                        }
                        onBlur={() => form.validateField("username")}
                        className={styles.input}
                      />
                    </div>
                    {usernameStatus.checking && (
                      <span className={styles.usernameChecking}>Checking username availability...</span>
                    )}
                    {usernameStatus.available === true && (
                      <span className={styles.usernameAvailable}>✓ Username is available</span>
                    )}
                    {usernameStatus.available === false && (
                      <span className={styles.usernameTaken}>✗ Username is already taken</span>
                    )}
                    {form.errors.username && typeof form.errors.username === "string" && (
                      <span className={styles.error}>{form.errors.username}</span>
                    )}
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <Label htmlFor="email" className={styles.label}>
                    <Mail size={16} />
                    Email
                  </Label>
                  <div className={styles.inputWrapper}>
                    <Input
                      id="email"
                      type="email"
                      placeholder="your.email@example.com"
                      value={form.values.email}
                      onChange={(e) =>
                        form.setValues((prev) => ({ ...prev, email: e.target.value }))
                      }
                      onBlur={() => form.validateField("email")}
                      className={styles.input}
                    />
                  </div>
                  {(form.errors.email || authError) && (
                    <span className={styles.error}>{(typeof form.errors.email === 'string' ? form.errors.email : '') || (typeof authError === 'string' ? authError : '')}</span>
                  )}
                </div>

                <div className={styles.fieldGroup}>
                  <Label htmlFor="dateOfBirth" className={styles.label}>
                    <Calendar size={16} />
                    Date of Birth
                  </Label>
                  <div className={styles.inputWrapper}>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={form.values.dateOfBirth}
                      onChange={(e) =>
                        form.setValues((prev) => ({ ...prev, dateOfBirth: e.target.value }))
                      }
                      onBlur={() => form.validateField("dateOfBirth")}
                      className={styles.input}
                    />
                  </div>
                  {form.errors.dateOfBirth && typeof form.errors.dateOfBirth === "string" && (
                    <span className={styles.error}>{form.errors.dateOfBirth}</span>
                  )}
                  {isMinorAge && (
                    <div className={styles.minorNotice}>
                      <span className={styles.minorText}>
                        🔒 Under 18? You'll need parental consent to use all features.
                      </span>
                    </div>
                  )}
                </div>

                <div className={styles.fieldRow}>
                  <div className={styles.fieldGroup}>
                    <Label htmlFor="password" className={styles.label}>
                      <Lock size={16} />
                      Password
                    </Label>
                    <div className={styles.inputWrapper}>
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Create a strong password"
                        value={form.values.password}
                        onChange={(e) =>
                          form.setValues((prev) => ({ ...prev, password: e.target.value }))
                        }
                        onBlur={() => form.validateField("password")}
                        className={styles.input}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className={styles.passwordToggle}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {form.errors.password && typeof form.errors.password === "string" && (
                      <span className={styles.error}>{form.errors.password}</span>
                    )}
                  </div>

                  <div className={styles.fieldGroup}>
                    <Label htmlFor="confirmPassword" className={styles.label}>
                      <Lock size={16} />
                      Confirm Password
                    </Label>
                    <div className={styles.inputWrapper}>
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm your password"
                        value={form.values.confirmPassword}
                        onChange={(e) =>
                          form.setValues((prev) => ({ ...prev, confirmPassword: e.target.value }))
                        }
                        onBlur={() => form.validateField("confirmPassword")}
                        className={styles.input}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className={styles.passwordToggle}
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {form.errors.confirmPassword && typeof form.errors.confirmPassword === "string" && (
                      <span className={styles.error}>{form.errors.confirmPassword}</span>
                    )}
                  </div>
                </div>

                {/* More Information Section */}
                <div className={styles.moreInfoSection}>
                  <h2 className={styles.moreInfoTitle}>More Information</h2>
                  <div className={styles.fieldGroup}>
                    <Label className={styles.label}>Select Your Profession <span style={{color: 'var(--error)'}}>*</span></Label>
                    <div className={styles.checkboxGroup}>
                      {[
                        "Influencer", "Brand", "Content Creator", "Artist", "Musician", "None"
                      ].map((prof) => (
                        <label key={prof} className={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={form.values.profession.includes(prof as RegisterFormData["profession"][number])}
                            onChange={(e) => {
                              if (e.target.checked) {
                                form.setValues((prev) => ({ ...prev, profession: [...prev.profession, prof as RegisterFormData["profession"][number]] }));
                              } else {
                                form.setValues((prev) => ({ ...prev, profession: prev.profession.filter((p) => p !== prof) }));
                              }
                            }}
                            className={styles.checkbox}
                          />
                          {prof}
                        </label>
                      ))}
                    </div>
                    {form.errors.profession && typeof form.errors.profession === "string" && (
                      <span className={styles.error}>{form.errors.profession}</span>
                    )}
                  </div>
                  <div className={styles.fieldGroup}>
                    <Label className={styles.label}>Are you a creator who produces 18+ content? <span style={{color: 'var(--error)'}}>*</span></Label>
                    <div className={styles.radioGroup}>
                      {["Yes", "No"].map((opt) => (
                        <label key={opt} className={styles.checkboxLabel}>
                          <input
                            type="radio"
                            name="is18ContentCreator"
                            checked={form.values.is18ContentCreator === (opt as RegisterFormData["is18ContentCreator"])}
                            onChange={() => form.setValues((prev) => ({ ...prev, is18ContentCreator: opt as RegisterFormData["is18ContentCreator"] }))}
                            className={styles.checkbox}
                          />
                          {opt}
                        </label>
                      ))}
                    </div>
                    {form.errors.is18ContentCreator && typeof form.errors.is18ContentCreator === "string" && (
                      <span className={styles.error}>{form.errors.is18ContentCreator}</span>
                    )}
                  </div>
                </div>

                <div className={styles.termsSection}>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={form.values.acceptTerms}
                      onChange={(e) =>
                        form.setValues((prev) => ({ ...prev, acceptTerms: e.target.checked }))
                      }
                      className={styles.checkbox}
                    />
                    <span className={styles.checkboxText}>
                      I agree to the{" "}
                      <Link href="/terms" className={styles.termsLink}>
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link href="/privacy" className={styles.termsLink}>
                        Privacy Policy
                      </Link>
                    </span>
                  </label>
                  {form.errors.acceptTerms && typeof form.errors.acceptTerms === "string" && (
                    <span className={styles.error}>{form.errors.acceptTerms}</span>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isLoading || authLoading}
                  className={styles.submitButton}
                  size="lg"
                >
                  {isLoading || authLoading ? (
                    "Creating Account..."
                  ) : (
                    <>
                      Create My Account
                      <ArrowRight size={20} />
                    </>
                  )}
                </Button>

                <div className={styles.divider}>
                  <span className={styles.dividerText}>or</span>
                </div>

                <div className={styles.socialButtons}>
                  <Button 
                    variant="outline" 
                    className={styles.socialButton}
                    onClick={handleGoogleSignUp}
                    disabled={googleLoading || isLoading}
                    type="button"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    {googleLoading ? "Signing up..." : "Sign up with Google"}
                  </Button>
                  
                  <Button variant="outline" className={styles.socialButton}>
                    <svg width="20" height="20" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
                      />
                    </svg>
                    Sign up with Facebook
                  </Button>
                </div>

                <div className={styles.loginPrompt}>
                  <span className={styles.promptText}>Already have an account?</span>
                  <Link href="/login" className={styles.loginLink}>
                    <Sparkles size={16} />
                    Sign In
                  </Link>
                </div>
              </form>
            </Form>
          </div>

          <div className={styles.sideContent}>
            <div className={styles.statsSection}>
              <h3 className={styles.statsTitle}>Join 100K+ Creators 🌟</h3>
              <div className={styles.stats}>
                <div className={styles.statItem}>
                  <div className={styles.statNumber}>$2.3M</div>
                  <div className={styles.statLabel}>Earned by creators</div>
                </div>
                <div className={styles.statItem}>
                  <div className={styles.statNumber}>500K</div>
                  <div className={styles.statLabel}>Tips sent daily</div>
                </div>
                <div className={styles.statItem}>
                  <div className={styles.statNumber}>98%</div>
                  <div className={styles.statLabel}>Creator satisfaction</div>
                </div>
              </div>
            </div>

            <div className={styles.features}>
              <div className={styles.feature}>
                <div className={styles.featureIcon}>💸</div>
                <div className={styles.featureText}>
                  <h3>Instant Payouts</h3>
                  <p>Get your earnings transferred instantly to your account</p>
                </div>
              </div>
              <div className={styles.feature}>
                <div className={styles.featureIcon}>👥</div>
                <div className={styles.featureText}>
                  <h3>Amazing Community</h3>
                  <p>Connect with like-minded creators and supportive fans</p>
                </div>
              </div>
              <div className={styles.feature}>
                <div className={styles.featureIcon}>🔒</div>
                <div className={styles.featureText}>
                  <h3>Safe & Secure</h3>
                  <p>Your data and earnings are protected with bank-level security</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {showEmailConfirmationNotice && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            background: '#fff',
            padding: '2rem',
            borderRadius: '12px',
            boxShadow: '0 2px 16px rgba(0,0,0,0.15)',
            maxWidth: '90vw',
            textAlign: 'center',
          }}>
            <h2 style={{marginBottom: '1rem'}}>Check Your Email</h2>
            <p style={{marginBottom: '2rem'}}>
              Registration successful!<br />
              Please check your email and confirm your account before logging in.
            </p>
            <button
              style={{
                background: '#7c3aed',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '0.75rem 2rem',
                fontSize: '1rem',
                cursor: 'pointer',
              }}
              onClick={() => window.location.href = '/login'}
            >
              Go to Login
            </button>
          </div>
        </div>
      )}
    </>
  );
}
