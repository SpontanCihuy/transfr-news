export const metadata = { title: 'Transfer Tracker AI', description: 'Live football transfers with AI + SSE' };
import './globals.css'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
