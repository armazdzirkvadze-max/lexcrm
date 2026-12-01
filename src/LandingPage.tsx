import { HeroSection } from '@/components/ui/hero-section-1'
import PricingSection from '@/components/ui/pricing'
import ClientFeedback from '@/components/ui/testimonial'
import Footer4Col from '@/components/ui/footer-column'

interface LandingPageProps {
  onSignIn: () => void
}

export default function LandingPage({ onSignIn }: LandingPageProps) {
  return (
    <div className="landing-page bg-white text-gray-900 min-h-screen">
      <HeroSection onSignIn={onSignIn} />
      <PricingSection onSignIn={onSignIn} />
      <ClientFeedback />
      <Footer4Col />
    </div>
  )
}
