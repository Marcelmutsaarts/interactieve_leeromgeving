'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Clock, Settings, Lock } from 'lucide-react'

interface BuilderVariantSelectorProps {
  onSelectVariant: (variant: 'quick' | 'advanced') => void
}

export default function BuilderVariantSelector({ onSelectVariant }: BuilderVariantSelectorProps) {
  return (
    <div className="min-h-screen bg-white">
      {/* Header Section */}
      <div className="bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 py-16 relative">
        
        {/* LeerLab Builder Brand Link */}
        <div className="absolute top-6 left-6">
          <Link
            href="/"
            className="text-2xl font-bold transition-colors hover:opacity-80"
          >
            <span className="text-purple-600">LeerLab</span>
            <span className="text-black"> Builder</span>
          </Link>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Kies je <span className="text-purple-600">Bouwmethode</span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Selecteer hoe je jouw interactieve leeromgeving wilt maken. 
              Beide opties gebruiken dezelfde krachtige AI-technologie.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Variant Selection Cards */}
      <div className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Snelle Variant - Actief */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative"
            >
              <div 
                onClick={() => onSelectVariant('quick')}
                className="h-full bg-gradient-to-br from-purple-100 to-indigo-100 rounded-2xl p-8 border-2 border-purple-300 hover:border-purple-400 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 cursor-pointer group"
              >
                {/* Icon */}
                <div className="w-16 h-16 bg-purple-200 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                  <Clock className="w-8 h-8 text-purple-700" />
                </div>

                {/* Content */}
                <h2 className="text-2xl font-bold text-gray-800 mb-4">
                  Snelle Variant
                </h2>
                <p className="text-gray-700 text-lg leading-relaxed mb-6">
                  Geef aan welke inhoud je wilt en laat AI meteen alle activiteiten (behalve YouTube) genereren. 
                  Klaar in ongeveer 1 minuut.
                </p>

                {/* Features */}
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center text-gray-700">
                    <span className="w-2 h-2 bg-purple-500 rounded-full mr-3"></span>
                    AI genereert automatisch alle activiteiten
                  </li>
                  <li className="flex items-center text-gray-700">
                    <span className="w-2 h-2 bg-purple-500 rounded-full mr-3"></span>
                    Pas overzicht en kleuren aan tijdens genereren
                  </li>
                  <li className="flex items-center text-gray-700">
                    <span className="w-2 h-2 bg-purple-500 rounded-full mr-3"></span>
                    Direct een deelbare link
                  </li>
                </ul>

                {/* CTA Button - decorative */}
                <div className="w-full bg-purple-600 text-white px-8 py-4 rounded-xl font-bold text-lg group-hover:bg-purple-700 transition-colors text-center">
                  Start Snelle Builder
                </div>
              </div>
            </motion.div>

            {/* Uitgebreide Variant - Active */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="relative"
            >
              <div 
                onClick={() => onSelectVariant('advanced')}
                className="h-full bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-800 rounded-2xl p-8 border-2 border-purple-500 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 cursor-pointer group"
              >
                {/* Recommended Badge */}
                <div className="absolute -top-4 left-8 bg-green-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                  Aanbevolen
                </div>
 
                {/* Icon */}
                <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                  <Settings className="w-8 h-8 text-white" />
                </div>
 
                {/* Content */}
                <h2 className="text-2xl font-bold text-white mb-4">
                  Uitgebreide Variant
                </h2>
                <p className="text-purple-100 text-lg leading-relaxed mb-6">
                  Krijg volledige controle over jouw leeromgeving. Bepaal de inhoud, 
                  kies activiteiten en personaliseer het uiterlijk van je leerlab.
                </p>
 
                {/* Features */}
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center text-purple-100">
                    <span className="w-2 h-2 bg-purple-300 rounded-full mr-3"></span>
                    Kies uit 6 verschillende leeractiviteiten
                  </li>
                  <li className="flex items-center text-purple-100">
                    <span className="w-2 h-2 bg-purple-300 rounded-full mr-3"></span>
                    Volledige personalisatie (kleuren, naam, school)
                  </li>
                  <li className="flex items-center text-purple-100">
                    <span className="w-2 h-2 bg-purple-300 rounded-full mr-3"></span>
                    Preview en feedback mogelijkheden
                  </li>
                  <li className="flex items-center text-purple-100">
                    <span className="w-2 h-2 bg-purple-300 rounded-full mr-3"></span>
                    Moeilijkheidsgraad aanpassingen
                  </li>
                </ul>
 
                {/* CTA Button - Now decorative */}
                <div className="w-full bg-white text-purple-700 px-8 py-4 rounded-xl font-bold text-lg hover:bg-purple-50 hover:shadow-lg transform hover:-translate-y-1 transition-all duration-300 flex items-center justify-center group pointer-events-none">
                  Start Uitgebreide Builder
                  <svg className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </div>
              </div>
            </motion.div>

          </div>

          {/* Help Text */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="text-center mt-12"
          >
            <p className="text-gray-600 max-w-2xl mx-auto">
              💡 <strong>Tip:</strong> Nieuwe gebruikers? Start met de uitgebreide variant om alle mogelijkheden 
              van LeerLab te ontdekken. Je kunt altijd later switchen naar de snelle variant.
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
} 