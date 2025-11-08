import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Neuro-Symbolic CARS - Compositional Generalization Framework',
  description: 'Advanced research tool for compositional generalization in contextual recommender systems',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
