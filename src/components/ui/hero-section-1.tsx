import React from 'react'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AnimatedGroup } from '@/components/ui/animated-group'
import { Navbar1 } from '@/components/ui/navbar-1'
import { cn } from '@/lib/utils'

const transitionVariants = {
  item: {
    hidden: { opacity: 0, filter: 'blur(12px)', y: 12 },
    visible: {
      opacity: 1,
      filter: 'blur(0px)',
      y: 0,
      transition: { type: 'spring', bounce: 0.3, duration: 1.5 },
    },
  },
}

interface HeroSectionProps {
  onSignIn?: () => void
}

export function HeroSection({ onSignIn }: HeroSectionProps) {
  return (
    <>
      <Navbar1 onSignIn={onSignIn} />
      <main className="overflow-hidden bg-white">
        <div
          aria-hidden
          className="z-[2] absolute inset-0 pointer-events-none isolate opacity-50 contain-strict hidden lg:block"
        >
          <div className="w-[35rem] h-[80rem] -translate-y-[350px] absolute left-0 top-0 -rotate-45 rounded-full bg-[radial-gradient(68.54%_68.72%_at_55.02%_31.46%,hsla(221,83%,62%,.08)_0,hsla(221,83%,55%,.02)_50%,hsla(221,83%,45%,0)_80%)]" />
          <div className="h-[80rem] absolute left-0 top-0 w-56 -rotate-45 rounded-full bg-[radial-gradient(50%_50%_at_50%_50%,hsla(221,83%,62%,.06)_0,hsla(221,83%,45%,.02)_80%,transparent_100%)] [translate:5%_-50%]" />
        </div>

        <section>
          <div className="relative pt-24 md:pt-36">
            <AnimatedGroup
              variants={{
                container: { visible: { transition: { delayChildren: 0.8 } } },
                item: {
                  hidden: { opacity: 0, y: 20 },
                  visible: { opacity: 1, y: 0, transition: { type: 'spring', bounce: 0.3, duration: 2 } },
                },
              }}
              className="absolute inset-0 -z-20"
            >
              <img
                src="https://images.unsplash.com/photo-1505664194779-8beaceb93744?q=80&w=2070&auto=format&fit=crop"
                alt="Legal office background"
                className="absolute inset-x-0 top-0 -z-20 w-full h-full object-cover opacity-[0.03]"
                width={2070}
                height={1380}
              />
            </AnimatedGroup>

            <div aria-hidden className="absolute inset-0 -z-10 size-full [background:radial-gradient(125%_125%_at_50%_100%,transparent_0%,white_75%)]" />

            <div className="mx-auto max-w-7xl px-6">
              <div className="text-center sm:mx-auto lg:mr-auto lg:mt-0">
                <AnimatedGroup variants={transitionVariants}>
                  {/* Badge */}
                  <a
                    href="#"
                    className="hover:bg-gray-100 bg-gray-50 group mx-auto flex w-fit items-center gap-4 rounded-full border border-gray-200 p-1 pl-4 shadow-sm transition-all duration-300"
                  >
                    <span className="text-gray-700 text-sm font-medium">New — AI-Powered Case Analytics</span>
                    <span className="block h-4 w-0.5 border-l border-gray-300 bg-gray-200" />
                    <div className="bg-white group-hover:bg-gray-50 size-6 overflow-hidden rounded-full duration-500 border border-gray-200">
                      <div className="flex w-12 -translate-x-1/2 duration-500 ease-in-out group-hover:translate-x-0">
                        <span className="flex size-6"><ArrowRight className="m-auto size-3 text-blue-600" /></span>
                        <span className="flex size-6"><ArrowRight className="m-auto size-3 text-blue-600" /></span>
                      </div>
                    </div>
                  </a>

                  <h1 className="mt-8 max-w-4xl mx-auto text-balance text-5xl md:text-6xl lg:mt-14 xl:text-7xl font-semibold text-gray-900 leading-tight">
                    The Legal Practice Platform Built for Modern Firms
                  </h1>
                  <p className="mx-auto mt-7 max-w-2xl text-balance text-lg text-gray-500">
                    Manage cases, clients, billing, and your entire team from one secure workspace — designed for legal professionals who demand precision.
                  </p>
                </AnimatedGroup>

                <AnimatedGroup
                  variants={{
                    container: { visible: { transition: { staggerChildren: 0.05, delayChildren: 0.75 } } },
                    ...transitionVariants,
                  }}
                  className="mt-10 flex flex-col items-center justify-center gap-3 md:flex-row"
                >
                  <div className="rounded-[14px] border border-blue-100 p-0.5 bg-blue-50/50">
                    <Button
                      size="lg"
                      className="rounded-xl px-6 text-base bg-blue-600 hover:bg-blue-700"
                      onClick={onSignIn}
                    >
                      Start Free Trial
                    </Button>
                  </div>
                  <Button
                    size="lg"
                    variant="ghost"
                    className="h-11 rounded-xl px-6 text-gray-600 hover:text-gray-900"
                    onClick={onSignIn}
                  >
                    Book a Demo
                  </Button>
                </AnimatedGroup>
              </div>
            </div>

            {/* App screenshot */}
            <AnimatedGroup
              variants={{
                container: { visible: { transition: { staggerChildren: 0.05, delayChildren: 0.9 } } },
                ...transitionVariants,
              }}
            >
              <div className="relative mt-12 overflow-hidden px-4 sm:mt-16 md:mt-20">
                <div aria-hidden className="bg-gradient-to-b to-white absolute inset-0 z-10 from-transparent from-35%" />
                <div className="bg-white relative mx-auto max-w-6xl overflow-hidden rounded-2xl border border-gray-200 p-3 shadow-xl shadow-gray-200/60">
                  <img
                    className="aspect-[15/8] relative rounded-xl w-full object-cover object-top"
                    src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=2070&auto=format&fit=crop"
                    alt="LexCRM dashboard"
                    width={2700}
                    height={1440}
                  />
                </div>
              </div>
            </AnimatedGroup>
          </div>
        </section>

        {/* Social proof logos */}
        <section className="bg-white pb-16 pt-16">
          <div className="mx-auto max-w-5xl px-6">
            <p className="text-center text-xs font-medium uppercase tracking-widest text-gray-400 mb-10">
              Trusted by law firms worldwide
            </p>
            <div className="grid grid-cols-4 gap-x-12 gap-y-8 max-w-2xl mx-auto sm:gap-x-16 sm:gap-y-14">
              {['nvidia', 'github', 'laravel', 'openai'].map((brand) => (
                <div key={brand} className="flex items-center justify-center">
                  <img
                    className="mx-auto h-5 w-auto opacity-40 grayscale"
                    src={`https://html.tailus.io/blocks/customers/${brand}.svg`}
                    alt={`${brand} logo`}
                    height={20}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
