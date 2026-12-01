import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { TimelineContent } from '@/components/ui/timeline-animation'
import { VerticalCutReveal } from '@/components/ui/vertical-cut-reveal'
import { cn } from '@/lib/utils'
import { Briefcase, CheckCheck, Database, Server, Users } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRef, useState } from 'react'

const plans = [
  {
    name: 'Solo',
    description: 'Perfect for solo practitioners managing a focused caseload.',
    price: 29,
    yearlyPrice: 290,
    buttonText: 'Start Free Trial',
    features: [
      { text: 'Up to 50 active cases', icon: <Briefcase size={18} /> },
      { text: '5 GB document storage', icon: <Database size={18} /> },
      { text: '1 attorney account', icon: <Server size={18} /> },
    ],
    includes: [
      'Everything you need to start:',
      'Unlimited clients',
      'Case documents & notes',
      'Calendar & deadlines',
      'Basic billing & invoicing',
      'Email support',
    ],
    popular: false,
    buttonVariant: 'outline' as const,
  },
  {
    name: 'Firm',
    description: 'Best value for growing practices with multiple attorneys.',
    price: 89,
    yearlyPrice: 890,
    buttonText: 'Start Free Trial',
    features: [
      { text: 'Unlimited cases & clients', icon: <Briefcase size={18} /> },
      { text: '50 GB document storage', icon: <Database size={18} /> },
      { text: 'Up to 15 team members', icon: <Users size={18} /> },
    ],
    includes: [
      'Everything in Solo, plus:',
      'Team collaboration tools',
      'Advanced billing reports',
      'Google Calendar sync',
      'Priority email & chat support',
      'Custom case types',
    ],
    popular: true,
    buttonVariant: 'default' as const,
  },
  {
    name: 'Enterprise',
    description: 'Unlimited access and dedicated support for large firms.',
    price: 249,
    yearlyPrice: 2490,
    buttonText: 'Contact Sales',
    features: [
      { text: 'Unlimited everything', icon: <Briefcase size={18} /> },
      { text: 'Unlimited storage', icon: <Database size={18} /> },
      { text: 'Unlimited team members', icon: <Users size={18} /> },
    ],
    includes: [
      'Everything in Firm, plus:',
      'Dedicated account manager',
      'Custom integrations & API',
      'SSO & advanced security',
      'SLA guarantee',
      'Onboarding & training',
    ],
    popular: false,
    buttonVariant: 'outline' as const,
  },
]

const PricingSwitch = ({ onSwitch, className }: { onSwitch: (value: string) => void; className?: string }) => {
  const [selected, setSelected] = useState('0')
  const handleSwitch = (value: string) => { setSelected(value); onSwitch(value) }
  return (
    <div className={cn('flex justify-center', className)}>
      <div className="relative z-10 mx-auto flex w-fit rounded-xl bg-gray-50 border border-gray-200 p-1">
        {[{ label: 'Monthly', value: '0' }, { label: 'Annual', sublabel: 'Save 20%', value: '1' }].map(({ label, sublabel, value }) => (
          <button
            key={value}
            onClick={() => handleSwitch(value)}
            className={cn(
              'relative z-10 w-fit cursor-pointer h-10 rounded-lg sm:px-5 px-3 font-medium transition-colors text-sm',
              selected === value ? 'text-white' : 'text-gray-500 hover:text-gray-900',
            )}
          >
            {selected === value && (
              <motion.span
                layoutId="pricing-switch"
                className="absolute inset-0 rounded-lg bg-blue-600 shadow-sm"
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            )}
            <span className="relative flex items-center gap-2">
              {label}
              {sublabel && (
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                  {sublabel}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

interface PricingSectionProps {
  onSignIn?: () => void
}

export default function PricingSection({ onSignIn }: PricingSectionProps) {
  const [isYearly, setIsYearly] = useState(false)
  const pricingRef = useRef<HTMLDivElement>(null)

  const revealVariants = {
    visible: (i: number) => ({ y: 0, opacity: 1, filter: 'blur(0px)', transition: { delay: i * 0.15, duration: 0.5 } }),
    hidden: { filter: 'blur(10px)', y: -20, opacity: 0 },
  }

  return (
    <section id="pricing" className="px-6 pt-20 pb-20 max-w-7xl mx-auto" ref={pricingRef}>
      <article className="text-left mb-10 space-y-4 max-w-2xl">
        <h2 className="md:text-5xl text-4xl font-semibold text-gray-900">
          <VerticalCutReveal
            splitBy="words"
            staggerDuration={0.12}
            staggerFrom="first"
            containerClassName="justify-start flex-wrap"
            transition={{ type: 'spring', stiffness: 250, damping: 40 }}
          >
            Simple, transparent pricing
          </VerticalCutReveal>
        </h2>

        <TimelineContent as="p" animationNum={0} customVariants={revealVariants} className="text-gray-500 max-w-lg">
          Start free for 14 days — no credit card required. Scale as your firm grows.
        </TimelineContent>

        <TimelineContent as="div" animationNum={1} customVariants={revealVariants}>
          <PricingSwitch onSwitch={(v) => setIsYearly(parseInt(v) === 1)} className="w-fit" />
        </TimelineContent>
      </article>

      <div className="grid md:grid-cols-3 gap-5">
        {plans.map((plan, index) => (
          <TimelineContent
            key={plan.name}
            as="div"
            animationNum={2 + index}
            customVariants={revealVariants}
          >
            <Card
              className={cn(
                'relative border h-full',
                plan.popular
                  ? 'border-blue-500 ring-2 ring-blue-500 bg-blue-50'
                  : 'border-gray-200 bg-white',
              )}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-medium">
                    Most Popular
                  </span>
                </div>
              )}
              <CardHeader>
                <h3 className="text-2xl font-semibold text-gray-900">{plan.name}</h3>
                <p className="text-sm text-gray-500">{plan.description}</p>
                <div className="flex items-baseline gap-1 pt-2">
                  <span className="text-4xl font-bold text-gray-900">
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={isYearly ? 'y' : 'm'}
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        transition={{ duration: 0.18 }}
                        className="inline-block"
                      >
                        ${isYearly ? plan.yearlyPrice : plan.price}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  <span className="text-gray-400 text-sm">/{isYearly ? 'year' : 'month'}</span>
                </div>
              </CardHeader>

              <CardContent>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onSignIn}
                  className={cn(
                    'w-full mb-5 py-3 px-4 rounded-xl text-sm font-medium transition-colors',
                    plan.popular
                      ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-200'
                      : 'bg-gray-900 text-white hover:bg-gray-800 shadow-sm',
                  )}
                >
                  {plan.buttonText}
                </motion.button>

                <div className="space-y-3 pt-4 border-t border-gray-200">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">Includes</p>
                  <p className="font-medium text-sm text-gray-900">{plan.includes[0]}</p>
                  <ul className="space-y-2">
                    {plan.includes.slice(1).map((feature, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className={cn(
                          'h-5 w-5 rounded-full grid place-content-center shrink-0',
                          plan.popular ? 'bg-blue-100' : 'bg-gray-100',
                        )}>
                          <CheckCheck className={cn('h-3 w-3', plan.popular ? 'text-blue-600' : 'text-gray-600')} />
                        </span>
                        <span className="text-sm text-gray-600">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TimelineContent>
        ))}
      </div>
    </section>
  )
}
