import React, { useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { z } from "zod";
import { Eye, EyeOff, Mail, Lock, Sparkles, Heart, ArrowRight } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Label } from "../components/Label";
import { useForm, Form } from "../components/Form";
import { PublicLayout } from "../components/PublicLayout";
import { useAuth } from "../helpers/useAuth";
import styles from "./Login.module.css";
import supabase from '../utils/supabase/client';

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const auth = useAuth() as any;
  
  // Handle case where auth context might not be available
  if (!auth) {
    console.error('[LOGIN] Auth context not available');
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        minHeight: '100vh',
        flexDirection: 'column',
        gap: '1rem'
      }}>
        <p>Error: Authentication system not initialized. Please refresh the page.</p>
      </div>
    );
  }
  
  const { signIn, signInWithGoogle, error: authError, isLoading: authLoading, user, isAuthReady } = auth;
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [forceShow, setForceShow] = useState(false);

  // Fallback timeout - show page after 3 seconds even if auth isn't ready
  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (!isAuthReady) {
        console.warn('[LOGIN] Auth not ready after 3s, showing page anyway');
        setForceShow(true);
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [isAuthReady]);

  // Redirect authenticated users to /feed
  React.useEffect(() => {
    console.log('[LOGIN REDIRECT DEBUG]', { isAuthReady, user });
    if (isAuthReady && user) {
      console.log('[LOGIN REDIRECT] Authenticated, redirecting to /feed');
      router.replace('/feed');
    }
  }, [isAuthReady, user, router]);

  const form = useForm({
    schema: loginSchema,
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const handleSubmit = async (data: LoginFormData) => {
    console.log('[LOGIN] Form submitted:', data);
    setIsLoading(true);
    try {
      const { error: loginError, data: loginData } = await signIn!(data.email, data.password);
      console.log('[LOGIN] login() response:', { loginError, loginData });
      if (!loginError && (loginData?.user || loginData?.session)) {
        console.log('[LOGIN] Success! Redirecting to /feed');
        router.push("/feed");
      } else {
        console.log('[LOGIN] Failure:', loginError, loginData);
        form.setFieldError("email", loginError?.message || "Invalid email or password");
      }
    } catch (error) {
      console.log('[LOGIN] Exception:', error);
      form.setFieldError("email", "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      const { error } = await signInWithGoogle();
      if (error) {
        console.error('Google sign-in error:', error);
        form.setFieldError("email", error.message || "Google sign-in failed");
      }
      // Note: Success redirect is handled by the auth callback
    } catch (error) {
      console.error('Google sign-in exception:', error);
      form.setFieldError("email", "Google sign-in failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  if (!isAuthReady && !forceShow) {
    // Show loading state while auth initializes
    return (
      <>
        <Head>
          <title>Login - Tip</title>
          <meta name="description" content="Sign in to your Tip account" />
        </Head>
        <div className={styles.container}>
          <div className={styles.background}>
            <div className={styles.blob1}></div>
            <div className={styles.blob2}></div>
            <div className={styles.blob3}></div>
          </div>
          <div className={styles.content}>
            <div className={styles.loginCard}>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                minHeight: '400px',
                flexDirection: 'column',
                gap: '1rem'
              }}>
                <Sparkles className={styles.logoIcon} style={{ animation: 'sparkle 2s ease-in-out infinite' }} />
                <p style={{ color: 'var(--muted-foreground)' }}>Loading...</p>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // ...existing code for the login form and page...
  return (
    <>
      <Head>
        <title>Login - Tip</title>
        <meta name="description" content="Sign in to your Tip account" />
      </Head>
      <div className={styles.container}>
      <div className={styles.background}>
        <div className={styles.blob1}></div>
        <div className={styles.blob2}></div>
        <div className={styles.blob3}></div>
      </div>
      
      <div className={styles.content}>
        <div className={styles.loginCard}>
          <div className={styles.header}>
            <div className={styles.logoSection}>
              <div className={styles.logoContainer}>
                <Sparkles className={styles.logoIcon} />
                <h1 className={styles.logoText}>Welcome Back</h1>
              </div>
              <p className={styles.subtitle}>
                Ready to create and connect? Let's get you back in! ✨
              </p>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className={styles.formContent}>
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
                  <span className={styles.error}>{String(form.errors.email || authError || '')}</span>
                )}
              </div>

              <div className={styles.fieldGroup}>
                <Label htmlFor="password" className={styles.label}>
                  <Lock size={16} />
                  Password
                </Label>
                <div className={styles.inputWrapper}>
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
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

              <div className={styles.forgotPassword}>
                <Link href="/forgot-password" className={styles.forgotLink}>
                  Forgot your password?
                </Link>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className={styles.submitButton}
                size="lg"
              >
                {isLoading ? (
                  "Logging in..."
                ) : (
                  <>
                    Log In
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
                  onClick={handleGoogleSignIn}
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
                  {googleLoading ? "Signing in..." : "Continue with Google"}
                </Button>
                
                <Button variant="outline" className={styles.socialButton}>
                  <svg width="20" height="20" viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
                    />
                  </svg>
                  Continue with Facebook
                </Button>
              </div>

              <div className={styles.signupPrompt}>
                <span className={styles.promptText}>New to Tip?</span>
                <Link href="/register" className={styles.signupLink}>
                  <Heart size={16} />
                  Create Account
                </Link>
              </div>
            </form>
          </Form>
        </div>

        <div className={styles.sideContent}>
          <div className={styles.testimonial}>
            <div className={styles.testimonialCard}>
              <div className={styles.testimonialContent}>
                <p className={styles.testimonialText}>
                  "Tip changed my life! I went from broke student to supporting my family through my art. The community here is everything! 💜"
                </p>
                <div className={styles.testimonialAuthor}>
                  <div className={styles.authorAvatar}>
                    <span>A</span>
                  </div>
                  <div className={styles.authorInfo}>
                    <span className={styles.authorName}>Alex Chen</span>
                    <span className={styles.authorTitle}>Digital Artist</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.features}>
            <div className={styles.feature}>
              <div className={styles.featureIcon}>💰</div>
              <div className={styles.featureText}>
                <h3>Instant Tips</h3>
                <p>Get paid instantly for your amazing content</p>
              </div>
            </div>
            <div className={styles.feature}>
              <div className={styles.featureIcon}>🌟</div>
              <div className={styles.featureText}>
                <h3>Real Community</h3>
                <p>Connect with people who truly appreciate your work</p>
              </div>
            </div>
            <div className={styles.feature}>
              <div className={styles.featureIcon}>🚀</div>
              <div className={styles.featureText}>
                <h3>Zero Ads</h3>
                <p>Focus on creating, not chasing algorithmic trends</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
