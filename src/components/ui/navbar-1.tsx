import * as React from 'react'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, Scale } from 'lucide-react'
import { cn } from '@/lib/utils'

const menuItems = [
  { name: 'Features', href: '#features' },
  { name: 'Pricing', href: '#pricing' },
  { name: 'Testimonials', href: '#testimonials' },
  { name: 'About', href: '#about' },
]

interface Navbar1Props {
  onSignIn?: () => void
}

const Navbar1 = ({ onSignIn }: Navbar1Props) => {
  const [isOpen, setIsOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)

  React.useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header>
      <nav
        data-state={isOpen ? 'active' : undefined}
        className="fixed z-20 w-full px-2 group"
      >
        <div
          className={cn(
            'mx-auto mt-2 max-w-6xl px-6 transition-all duration-300 lg:px-12',
            isScrolled && 'bg-white/80 max-w-4xl rounded-2xl border backdrop-blur-lg lg:px-5 shadow-sm',
          )}
        >
          <div className="relative flex flex-wrap items-center justify-between gap-6 py-3 lg:gap-0 lg:py-4">
            <div className="flex w-full justify-between lg:w-auto">
              <a href="#" aria-label="home" className="flex items-center gap-2">
                <Scale className="h-6 w-6 text-blue-600" strokeWidth={1.8} />
                <span className="text-lg font-semibold text-gray-900">LexCRM</span>
              </a>
              <motion.button
                onClick={() => setIsOpen(!isOpen)}
                aria-label={isOpen ? 'Close Menu' : 'Open Menu'}
                className="relative z-20 -m-2.5 -mr-4 block cursor-pointer p-2.5 lg:hidden"
                whileTap={{ scale: 0.9 }}
              >
                {isOpen
                  ? <X className="m-auto size-6" />
                  : <Menu className="m-auto size-6" />
                }
              </motion.button>
            </div>

            <div className="absolute inset-0 m-auto hidden size-fit lg:block">
              <ul className="flex gap-8 text-sm">
                {menuItems.map((item, index) => (
                  <li key={index}>
                    <motion.a
                      href={item.href}
                      className="text-muted-foreground hover:text-foreground block duration-150 text-gray-600 hover:text-gray-900"
                      whileHover={{ y: -1 }}
                      transition={{ duration: 0.15 }}
                    >
                      {item.name}
                    </motion.a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="hidden lg:flex items-center gap-3">
              <motion.button
                onClick={onSignIn}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className={cn(
                  'px-4 py-2 text-sm rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors',
                  isScrolled && 'hidden',
                )}
              >
                Sign In
              </motion.button>
              <motion.button
                onClick={onSignIn}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                {isScrolled ? 'Get Started Free' : 'Start Free Trial'}
              </motion.button>
            </div>

            <AnimatePresence>
              {isOpen && (
                <motion.div
                  className="w-full pb-6 lg:hidden"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <ul className="space-y-4 text-sm pt-4 border-t border-gray-100">
                    {menuItems.map((item, index) => (
                      <motion.li
                        key={index}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <a href={item.href} className="text-gray-600 hover:text-gray-900" onClick={() => setIsOpen(false)}>
                          {item.name}
                        </a>
                      </motion.li>
                    ))}
                  </ul>
                  <div className="flex flex-col gap-2 pt-4">
                    <button onClick={() => { onSignIn?.(); setIsOpen(false) }} className="w-full py-2.5 text-sm rounded-lg border border-gray-200 text-gray-700">Sign In</button>
                    <button onClick={() => { onSignIn?.(); setIsOpen(false) }} className="w-full py-2.5 text-sm rounded-lg bg-blue-600 text-white">Start Free Trial</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </nav>
    </header>
  )
}

export { Navbar1 }
