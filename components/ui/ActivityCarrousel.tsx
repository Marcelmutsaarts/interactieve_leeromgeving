'use client'

import React, { useCallback, useEffect } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import Autoplay from 'embla-carousel-autoplay'
import { type ActivityDefinition } from '../../lib/activities/registry'
import { ActivityPreviewCard } from './ActivityPreviewCard'

interface ActivityCarrouselProps {
  activities: ActivityDefinition[]
  category?: string
  autoplay?: boolean
  className?: string
}

export function ActivityCarrousel({ 
  activities, 
  category, 
  autoplay = true,
  className = ''
}: ActivityCarrouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { 
      loop: true,
      align: 'center',
      skipSnaps: false,
      dragFree: true
    },
    autoplay ? [Autoplay({ delay: 4000, stopOnInteraction: false })] : []
  )

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev()
  }, [emblaApi])

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext()
  }, [emblaApi])

  useEffect(() => {
    if (emblaApi) {
      // Pause autoplay on hover
      const emblaNode = emblaApi.rootNode()
      
      const handleMouseEnter = () => {
        if (autoplay) emblaApi.plugins().autoplay?.stop()
      }
      
      const handleMouseLeave = () => {
        if (autoplay) emblaApi.plugins().autoplay?.play()
      }

      emblaNode.addEventListener('mouseenter', handleMouseEnter)
      emblaNode.addEventListener('mouseleave', handleMouseLeave)

      return () => {
        emblaNode.removeEventListener('mouseenter', handleMouseEnter)
        emblaNode.removeEventListener('mouseleave', handleMouseLeave)
      }
    }
  }, [emblaApi, autoplay])

  if (!activities.length) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Geen activiteiten beschikbaar</p>
      </div>
    )
  }

  return (
    <div className={`relative ${className}`}>
      {/* Navigation Buttons */}
      <button
        onClick={scrollPrev}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-purple-100/50 backdrop-blur-lg border border-purple-200 rounded-full p-3 hover:shadow-lg hover:bg-purple-100/70 transition-all duration-300 group"
        aria-label="Vorige activiteit"
      >
        <svg className="w-6 h-6 text-purple-600 group-hover:text-purple-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <button
        onClick={scrollNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-purple-100/50 backdrop-blur-lg border border-purple-200 rounded-full p-3 hover:shadow-lg hover:bg-purple-100/70 transition-all duration-300 group"
        aria-label="Volgende activiteit"
      >
        <svg className="w-6 h-6 text-purple-600 group-hover:text-purple-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Carrousel Container */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {activities.map((activity, index) => (
            <div 
              key={activity.id} 
              className="flex-[0_0_85%] md:flex-[0_0_40%] lg:flex-[0_0_30%] min-w-0 pl-3 pr-3"
            >
              <ActivityPreviewCard 
                activity={activity}
                index={index}
                category={category}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Category Badge */}
      {category && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10">
                     <div className="bg-purple-100/50 backdrop-blur-lg border border-purple-200 px-4 py-2 rounded-full">
            <span className="text-purple-700 font-medium text-sm capitalize">
              {category.replace('-', ' & ')}
            </span>
          </div>
        </div>
      )}


    </div>
  )
} 