'use client'
import { useState } from 'react'
import { Form, Input, Button, Card, Typography, Alert } from 'antd'
import { MailOutlined } from '@ant-design/icons'
import Link from 'next/link'
import { authApi } from '@/lib/api'

const { Title, Text } = Typography

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const onFinish = async (values: { email: string }) => {
    setLoading(true)
    setError('')
    try {
      await authApi.forgotPassword(values)
      setSent(true)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <Card style={{ width: 420, borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={2} style={{ margin: 0, color: '#1677ff' }}>Forgot Password</Title>
          <Text type="secondary">Enter your email to receive a reset link</Text>
        </div>

        {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 16 }} />}

        {sent ? (
          <Alert
            message="Reset link sent!"
            description="If this email exists, a password reset link has been sent. Check your inbox."
            type="success"
            showIcon
            style={{ marginBottom: 16 }}
          />
        ) : (
          <Form layout="vertical" onFinish={onFinish} size="large">
            <Form.Item name="email" rules={[{ required: true, type: 'email', message: 'Enter a valid email' }]}>
              <Input prefix={<MailOutlined />} placeholder="Email address" />
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit" block loading={loading}>
                Send Reset Link
              </Button>
            </Form.Item>
          </Form>
        )}

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Link href="/auth/login" style={{ color: '#1677ff' }}>Back to Login</Link>
        </div>
      </Card>
    </div>
  )
}
