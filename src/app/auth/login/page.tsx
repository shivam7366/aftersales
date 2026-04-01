"use client";
import { useState, useEffect, useLayoutEffect, useCallback, useRef } from "react";
import { Form, Input, Button, Card, Typography, Divider, Alert, Spin } from "antd";
import { MailOutlined, LockOutlined } from "@ant-design/icons";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { GoogleCredentialResponse } from "@/lib/types";

const { Title, Text } = Typography;

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleButtonStatus, setGoogleButtonStatus] = useState<
    "loading" | "ready" | "unavailable"
  >("loading");
  const [error, setError] = useState("");
  const googleBtnHostRef = useRef<HTMLDivElement>(null);
  const googleInitRef = useRef(false);
  const handleGoogleResponseRef = useRef<
    (response: GoogleCredentialResponse) => void
  >(() => {});

  const redirectByRole = useCallback(
    (role: string) => {
      if (role === "admin") router.replace("/admin");
      else if (role === "service_professional") router.replace("/professional");
      else router.replace("/customer");
    },
    [router],
  );

  const handleGoogleResponse = useCallback(
    async (response: GoogleCredentialResponse) => {
      setGoogleLoading(true);
      setError("");
      try {
        const res = await authApi.googleAuth(response.credential);
        const { access, refresh, user } = res.data.data || res.data;
        setAuth(user, access, refresh);
        redirectByRole(user.role);
      } catch (err: unknown) {
        const ax = err as { response?: { data?: { message?: string } } };
        setError(ax.response?.data?.message || "Google login failed.");
      } finally {
        setGoogleLoading(false);
      }
    },
    [setAuth, redirectByRole],
  );

  handleGoogleResponseRef.current = handleGoogleResponse;

  /**
   * Use Google's renderButton (embedded iframe) instead of prompt() / One Tap.
   * One Tap is often blocked or invisible in Safari, Firefox (strict), and
   * after repeated dismissals; the official button works from a direct click.
   */
  useLayoutEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      setGoogleButtonStatus("unavailable");
      return;
    }

    const host = googleBtnHostRef.current;
    if (!host) return;

    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let failTimer: ReturnType<typeof setTimeout> | null = null;

    const mountGoogleButton = () => {
      if (cancelled || !host || googleInitRef.current) return;
      const gsi = window.google?.accounts?.id;
      if (!gsi) return;

      googleInitRef.current = true;
      host.innerHTML = "";

      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (r: GoogleCredentialResponse) =>
          handleGoogleResponseRef.current(r),
        auto_select: false,
        use_fedcm_for_prompt: false,
      });

      const width = Math.min(
        400,
        Math.max(280, Math.floor(host.getBoundingClientRect().width) || 372),
      );

      gsi.renderButton(host, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width,
        logo_alignment: "left",
      });

      if (!cancelled) setGoogleButtonStatus("ready");
    };

    if (window.google?.accounts?.id) {
      mountGoogleButton();
    } else {
      pollTimer = setInterval(() => {
        if (window.google?.accounts?.id) {
          if (pollTimer) clearInterval(pollTimer);
          pollTimer = null;
          mountGoogleButton();
        }
      }, 50);
      failTimer = setTimeout(() => {
        if (pollTimer) clearInterval(pollTimer);
        pollTimer = null;
        if (!googleInitRef.current && !cancelled) {
          setGoogleButtonStatus("unavailable");
        }
      }, 15000);
    }

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      if (failTimer) clearTimeout(failTimer);
      googleInitRef.current = false;
      host.innerHTML = "";
    };
  }, [GOOGLE_CLIENT_ID]);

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

        {!GOOGLE_CLIENT_ID && (
          <Alert
            type="warning"
            showIcon
            message="Google Sign-In is not configured (missing NEXT_PUBLIC_GOOGLE_CLIENT_ID)."
            style={{ marginBottom: 12 }}
          />
        )}

        <div
          style={{
            minHeight: 52,
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
            justifyContent: "center",
          }}
        >
          {googleButtonStatus === "loading" && GOOGLE_CLIENT_ID && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "rgba(255,255,255,0.85)",
                borderRadius: 8,
              }}
            >
              <Spin size="small" tip="Loading Google Sign-In…" />
            </div>
          )}
          {googleButtonStatus === "unavailable" && GOOGLE_CLIENT_ID && (
            <Alert
              type="info"
              showIcon
              message="Could not load Google Sign-In. Check your network, disable strict blocking for accounts.google.com, and try refreshing the page."
            />
          )}
          <div
            ref={googleBtnHostRef}
            style={{
              width: "100%",
              minHeight: 52,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          />
          {googleLoading && googleButtonStatus === "ready" && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(255,255,255,0.6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 8,
                zIndex: 2,
              }}
            >
              <Spin />
            </div>
          )}
        </div>

        <div style={{ textAlign: "center", marginTop: 24 }}>
          <Text type="secondary">
            Don't have an account? <Link href="/auth/register">Register</Link>
          </Text>
        </div>
      </Card>
    </div>
  );
}
