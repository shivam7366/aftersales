'use client'
import { useState } from 'react'
import { Form, Input, Button, Card, Typography, Alert } from 'antd'
import { MailOutlined, LockOutlined, UserOutlined, PhoneOutlined } from '@ant-design/icons'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authApi } from '@/lib/api'

const { Title, Text } = Typography

export default function RegisterPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const onFinish = async (values: any) => {
    setLoading(true)
    setError('')
    try {
      await authApi.register(values)
      router.push(`/auth/verify-otp?email=${encodeURIComponent(values.email)}`)
    } catch (err: any) {
      const errors = err.response?.data?.errors
      if (errors) {
        const msgs = Object.values(errors).flat().join(', ')
        setError(msgs as string)
      } else {
        setError(err.response?.data?.message || 'Registration failed.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <Card style={{ width: 460, borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={2} style={{ margin: 0, color: '#1677ff' }}>Create Account</Title>
          <Text type="secondary">Register to get started</Text>
        </div>

        {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 16 }} />}

        <Form layout="vertical" onFinish={onFinish} size="large">
          <Form.Item name="first_name" rules={[{ required: true, message: 'Enter your first name' }]}>
            <Input prefix={<UserOutlined />} placeholder="First name" />
          </Form.Item>

          <Form.Item name="last_name" rules={[{ required: true, message: 'Enter your last name' }]}>
            <Input prefix={<UserOutlined />} placeholder="Last name" />
          </Form.Item>

          <Form.Item name="email" rules={[{ required: true, type: 'email', message: 'Enter a valid email' }]}>
            <Input prefix={<MailOutlined />} placeholder="Email address" />
          </Form.Item>

          <Form.Item name="phone_number">
            <Input prefix={<PhoneOutlined />} placeholder="Phone number (optional)" />
          </Form.Item>

          <Form.Item name="password" rules={[{ required: true, min: 8, message: 'Password must be at least 8 characters' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="Password" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              Create Account
            </Button>
          </Form.Item>
        </Form>

        <div style={{ textAlign: 'center' }}>
          <Text type="secondary">
            Already have an account?{' '}
            <Link href="/auth/login" style={{ color: '#1677ff', fontWeight: 600 }}>
              Sign in
            </Link>
          </Text>
        </div>
      </Card>
    </div>
  )
}
