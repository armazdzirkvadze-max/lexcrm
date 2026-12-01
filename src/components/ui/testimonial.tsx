import { TimelineContent } from '@/components/ui/timeline-animation'
import { useRef } from 'react'

const testimonials = [
  {
    quote: 'LexCRM transformed how our firm manages cases. We cut administrative time by 40% in the first month. The billing module alone paid for itself.',
    name: 'Margaret Chen',
    title: 'Managing Partner, Chen & Associates',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=688&auto=format&fit=crop',
    bg: 'bg-white',
    text: 'text-gray-900',
  },
  {
    quote: 'Finally, a legal CRM that actually understands how law firms work. The case detail view with documents and notes is a game-changer.',
    name: 'David Okafor',
    title: 'Senior Attorney, Okafor Law Group',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=687&auto=format&fit=crop',
    bg: 'bg-blue-600',
    text: 'text-white',
  },
  {
    quote: 'Our team of 12 attorneys now operates on a single platform. Collaboration is seamless, and nothing falls through the cracks.',
    name: 'Reacher Ndiaye',
    title: 'CEO, Continental Legal Partners',
    avatar: 'https://images.unsplash.com/photo-1566753323558-f4e0952af115?q=80&w=1021&auto=format&fit=crop',
    bg: 'bg-gray-900',
    text: 'text-white',
  },
  {
    quote: 'The calendar integration and deadline tracking saved us from a major oversight. I recommend LexCRM to every firm I work with.',
    name: 'Sarah Whitmore',
    title: 'Partner, Whitmore & Flynn LLP',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=761&auto=format&fit=crop',
    bg: 'bg-gray-900',
    text: 'text-white',
  },
  {
    quote: 'Switching to LexCRM was the best decision we made last year. Client management and billing are now completely pain-free.',
    name: 'James Ramirez',
    title: 'Founding Partner, Ramirez Litigation',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=687&auto=format&fit=crop',
    bg: 'bg-blue-600',
    text: 'text-white',
  },
  {
    quote: 'The multi-language support was critical for our international practice. LexCRM handles everything from one secure, elegant workspace.',
    name: 'Anika Patel',
    title: 'Head of Operations, Global Legal Group',
    avatar: 'https://images.unsplash.com/photo-1614644147724-2d4785d69962?q=80&w=764&auto=format&fit=crop',
    bg: 'bg-white',
    text: 'text-gray-900',
  },
]

function TestimonialCard({
  quote, name, title, avatar, bg, text, animationNum
}: typeof testimonials[0] & { animationNum: number }) {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <TimelineContent
      animationNum={animationNum}
      customVariants={{
        hidden: { opacity: 0, y: -20, filter: 'blur(10px)' },
        visible: (i: number) => ({ opacity: 1, y: 0, filter: 'blur(0px)', transition: { delay: i * 0.12, duration: 0.5 } }),
      }}
      className={`flex flex-col justify-between rounded-xl border border-gray-200 p-5 ${bg} ${text}`}
    >
      <p className="text-sm leading-relaxed">"{quote}"</p>
      <div className="flex items-center justify-between pt-5">
        <div>
          <h4 className="font-semibold text-sm">{name}</h4>
          <p className={`text-xs mt-0.5 ${text === 'text-white' ? 'text-white/70' : 'text-gray-500'}`}>{title}</p>
        </div>
        <img
          src={avatar}
          alt={name}
          width={64}
          height={64}
          className="w-12 h-12 rounded-xl object-cover"
        />
      </div>
    </TimelineContent>
  )
}

function ClientFeedback() {
  const testimonialRef = useRef<HTMLDivElement>(null)

  return (
    <section id="testimonials" className="w-full bg-white" ref={testimonialRef}>
      <div className="container mx-auto px-6 py-20">
        <div className="max-w-2xl mx-auto text-center space-y-3 mb-12">
          <TimelineContent
            as="h2"
            className="text-4xl font-semibold text-gray-900"
            animationNum={0}
            customVariants={{
              hidden: { opacity: 0, y: -20, filter: 'blur(10px)' },
              visible: (i: number) => ({ opacity: 1, y: 0, filter: 'blur(0px)', transition: { delay: i * 0.1, duration: 0.5 } }),
            }}
          >
            Trusted by legal professionals worldwide
          </TimelineContent>
          <TimelineContent
            as="p"
            className="text-gray-500"
            animationNum={1}
            customVariants={{
              hidden: { opacity: 0, y: -20, filter: 'blur(10px)' },
              visible: (i: number) => ({ opacity: 1, y: 0, filter: 'blur(0px)', transition: { delay: i * 0.1, duration: 0.5 } }),
            }}
          >
            Law firms of every size use LexCRM to run a more organised, efficient practice.
          </TimelineContent>
        </div>

        <div className="grid lg:grid-cols-3 gap-3">
          {/* Column 1 */}
          <div className="flex flex-col gap-3">
            <TestimonialCard {...testimonials[0]} animationNum={2} />
            <TestimonialCard {...testimonials[1]} animationNum={3} />
          </div>
          {/* Column 2 */}
          <div className="flex flex-col gap-3">
            <TestimonialCard {...testimonials[2]} animationNum={4} />
            <TestimonialCard {...testimonials[3]} animationNum={5} />
          </div>
          {/* Column 3 */}
          <div className="flex flex-col gap-3">
            <TestimonialCard {...testimonials[4]} animationNum={6} />
            <TestimonialCard {...testimonials[5]} animationNum={7} />
          </div>
        </div>
      </div>
    </section>
  )
}

export default ClientFeedback
