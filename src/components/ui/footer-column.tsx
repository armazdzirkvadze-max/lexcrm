import { Scale, Globe, Mail, MapPin, Phone, MessageCircle, Code2 } from 'lucide-react'

const data = {
  company: { name: 'LexCRM', description: 'The legal practice management platform built for modern law firms. Manage cases, clients, billing, and your team from one secure workspace.' },
  product: [
    { text: 'Case Management', href: '#' },
    { text: 'Client Portal', href: '#' },
    { text: 'Billing & Invoicing', href: '#' },
    { text: 'Calendar & Events', href: '#' },
    { text: 'Team Management', href: '#' },
  ],
  company_links: [
    { text: 'About Us', href: '#' },
    { text: 'Pricing', href: '#pricing' },
    { text: 'Blog', href: '#' },
    { text: 'Careers', href: '#' },
  ],
  support: [
    { text: 'Documentation', href: '#' },
    { text: 'Help Center', href: '#' },
    { text: 'Contact Support', href: '#', indicator: true },
    { text: 'Status', href: '#' },
  ],
  contact: [
    { icon: Mail, text: 'hello@lexcrm.io' },
    { icon: Phone, text: '+1 (555) 234-5678' },
    { icon: MapPin, text: 'San Francisco, CA', isAddress: true },
  ],
}

const socials = [
  { icon: MessageCircle, href: '#', label: 'Twitter / X' },
  { icon: Code2, href: '#', label: 'GitHub' },
  { icon: Globe, href: '#', label: 'LinkedIn' },
]

export default function Footer4Col() {
  return (
    <footer className="bg-gray-50 border-t border-gray-200 mt-16 w-full">
      <div className="mx-auto max-w-7xl px-6 pt-16 pb-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <Scale className="h-6 w-6 text-blue-600" strokeWidth={1.8} />
              <span className="text-xl font-semibold text-gray-900">{data.company.name}</span>
            </div>
            <p className="text-gray-500 text-sm leading-relaxed max-w-xs">{data.company.description}</p>
            <ul className="mt-6 flex gap-4">
              {socials.map(({ icon: Icon, href, label }) => (
                <li key={label}>
                  <a href={href} className="text-gray-400 hover:text-gray-700 transition-colors">
                    <span className="sr-only">{label}</span>
                    <Icon className="size-5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 lg:col-span-3">
            <div>
              <p className="text-sm font-semibold text-gray-900 mb-4">Product</p>
              <ul className="space-y-3 text-sm">
                {data.product.map(({ text, href }) => (
                  <li key={text}><a href={href} className="text-gray-500 hover:text-gray-900 transition-colors">{text}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900 mb-4">Company</p>
              <ul className="space-y-3 text-sm">
                {data.company_links.map(({ text, href }) => (
                  <li key={text}><a href={href} className="text-gray-500 hover:text-gray-900 transition-colors">{text}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900 mb-4">Contact</p>
              <ul className="space-y-3 text-sm">
                {data.contact.map(({ icon: Icon, text, isAddress }) => (
                  <li key={text}>
                    <a href="#" className="flex items-start gap-2 text-gray-500 hover:text-gray-900 transition-colors">
                      <Icon className="size-4 mt-0.5 shrink-0 text-blue-600" />
                      {isAddress
                        ? <address className="not-italic">{text}</address>
                        : <span>{text}</span>
                      }
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-400">&copy; {new Date().getFullYear()} LexCRM. All rights reserved.</p>
          <div className="flex gap-6 text-sm text-gray-400">
            <a href="#" className="hover:text-gray-700 transition-colors">Privacy</a>
            <a href="#" className="hover:text-gray-700 transition-colors">Terms</a>
            <a href="#" className="hover:text-gray-700 transition-colors">Security</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
