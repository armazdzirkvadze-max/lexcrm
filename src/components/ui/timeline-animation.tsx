import { motion, useInView, Variants } from 'framer-motion'
import { ElementType, ReactNode, RefObject, useRef } from 'react'
import { cn } from '@/lib/utils'
import React from 'react'

interface TimelineContentProps {
  children: ReactNode
  as?: ElementType
  className?: string
  animationNum?: number
  timelineRef?: RefObject<HTMLElement | null>
  customVariants?: {
    visible: ((i: number) => object) | object
    hidden: object
  }
}

export function TimelineContent({
  children,
  as: Tag = 'div',
  className,
  animationNum = 0,
  customVariants,
}: TimelineContentProps) {
  const ref = useRef<HTMLElement>(null)
  const isInView = useInView(ref as RefObject<Element>, { once: true, margin: '-5%' })

  const MotionTag = motion[Tag as keyof typeof motion] as typeof motion.div

  const defaultVariants: Variants = {
    hidden: { opacity: 0, y: 20, filter: 'blur(8px)' },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: { duration: 0.5, delay: animationNum * 0.1 },
    },
  }

  const resolvedVariants: Variants = customVariants
    ? {
        hidden: customVariants.hidden as Variants['hidden'],
        visible: (
          typeof customVariants.visible === 'function'
            ? (customVariants.visible as (i: number) => object)(animationNum)
            : customVariants.visible
        ) as Variants['visible'],
      }
    : defaultVariants

  return (
    <MotionTag
      ref={ref}
      className={cn(className)}
      initial="hidden"
      animate={isInView ? 'visible' : 'hidden'}
      variants={resolvedVariants}
    >
      {children}
    </MotionTag>
  )
}
