"use client";
import { useState, useEffect, useCallback } from "react";
import { Form, Input, Button, Card, Typography, Divider, Alert } from "antd";
import { MailOutlined, LockOutlined, GoogleOutlined } from "@ant-design/icons";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

const { Title, Text } = Typography;

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const redirectByRole = useCallback(
    (role: string) => {
      if (role === "admin") router.replace("/admin");
      else if (role === "service_professional") router.replace("/professional");
      else router.replace("/customer");
    },
    [router],
  );

  const handleGoogleResponse = useCallback(
    async (response: any) => {
      setGoogleLoading(true);
      setError("");
      try {
        const res = await authApi.googleAuth(response.credential);
        // Adjust this destructuring based on your specific API response structure
        const { access, refresh, user } = res.data.data || res.data;
        setAuth(user, access, refresh);
        redirectByRole(user.role);
      } catch (err: any) {
        setError(err.response?.data?.message || "Google login failed.");
      } finally {
        setGoogleLoading(false);
      }
    },
    [setAuth, redirectByRole],
  );

  // Initialize Google when the component mounts or script loads
  useEffect(() => {
    const initializeGoogle = () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleResponse,
          auto_select: false,
        });
      }
    };

    // If script is already loaded, init immediately.
    // Otherwise, the library handles the global 'google' object once ready.
    if (window.google) {
      initializeGoogle();
    } else {
      // Small timeout or event listener if needed, but 'afterInteractive'
      // in layout usually covers this.
      const timer = setTimeout(initializeGoogle, 500);
      return () => clearTimeout(timer);
    }
  }, [handleGoogleResponse]);

  const handleGoogleLogin = () => {
    if (!window.google?.accounts?.id) {
      setError("Google Sign-In is still loading. Please wait a moment.");
      return;
    }
    // This triggers the Google "One Tap" prompt or the Account Chooser
    window.google.accounts.id.prompt();
  };

  const onFinish = async (values: any) => {
    setLoading(true);
    setError("");
    try {
      const res = await authApi.login(values);
      const { access, refresh, user } = res.data;
      setAuth(user, access, refresh);
      redirectByRole(user.role);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      }}
    >
      <Card
        style={{
          width: 420,
          borderRadius: 16,
          boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <Title level={2} style={{ margin: 0, color: "#1677ff" }}>
            AfterSales
          </Title>
          <Text type="secondary">Sign in to your account</Text>
        </div>

        {error && (
          <Alert
            message={error}
            type="error"
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        <Form layout="vertical" onFinish={onFinish} size="large">
          <Form.Item name="email" rules={[{ required: true, type: "email" }]}>
            <Input prefix={<MailOutlined />} placeholder="Email address" />
          </Form.Item>

          <Form.Item name="password" rules={[{ required: true }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="Password" />
          </Form.Item>

          <div style={{ textAlign: "right", marginBottom: 16 }}>
            <Link href="/auth/forgot-password">Forgot password?</Link>
          </div>

          <Button type="primary" htmlType="submit" block loading={loading}>
            Sign In
          </Button>
        </Form>

        <Divider>or</Divider>

        <Button
          block
          size="large"
          icon={<GoogleOutlined />}
          loading={googleLoading}
          onClick={handleGoogleLogin}
          style={{ borderRadius: 8, fontWeight: 500 }}
        >
          Continue with Google
        </Button>

        <div style={{ textAlign: "center", marginTop: 24 }}>
          <Text type="secondary">
            Don't have an account? <Link href="/auth/register">Register</Link>
          </Text>
        </div>
      </Card>
    </div>
  );
}
