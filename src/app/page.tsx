'use client';

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, useEffect } from 'react'

export default function HomePage() {
  // Carrousel data met de nieuwe afbeeldingen
  const carouselItems = [
    {
      id: 1,
      title: 'Interactieve Flashcards',
      description: 'Transformeer je lesstof naar dynamische flashcards die écht blijven hangen. Met slimme herhaling en visuele aantrekkelijkheid maken leerlingen op een speelse manier kennis met belangrijke concepten. Inclusief AI-feedback modus voor persoonlijke begeleiding en een spannende gamemodus die leren tot een uitdaging maakt.',
      image: '/images/flashcards.png',
      bgColor: 'from-purple-100 to-indigo-100'
    },
    {
      id: 2,
      title: 'Boeiende Quiz Games',
      description: 'Maak van toetsing een uitdaging waar leerlingen naar uitkijken! Onze slimme quizzes combineren verschillende vraagtypen met directe feedback en gamification elementen. Ideaal om kennis te testen én te versterken op een interactieve manier.',
      image: '/images/quiz.png',
      bgColor: 'from-indigo-100 to-blue-100'
    },
    {
      id: 3,
      title: 'AI Docent Assistent',
      description: 'Ontdek de kracht van jouw persoonlijke AI-leerassistent! Deze intelligente helper beantwoordt vragen, legt concepten uit en begeleidt leerlingen door complexe onderwerpen. 24/7 beschikbaar voor extra ondersteuning en verdieping.',
      image: '/images/aidocent.png',
      bgColor: 'from-blue-100 to-purple-100'
    },
    {
      id: 4,
      title: 'Levendige Theorie',
      description: 'Zeg vaarwel tegen saaie tekstblokken! Transformeer elke theoretische tekst naar een interactieve leerervaring met visuele elementen, praktische voorbeelden en engaging content. Maak complexe onderwerpen toegankelijk en boeiend.',
      image: '/images/theorie.png',
      bgColor: 'from-purple-100 to-pink-100'
    },
    {
      id: 5,
      title: 'Examenvragen',
      description: 'Bereid leerlingen optimaal voor met realistische examenvragen gebaseerd op een casus. Van reproductievragen tot toepassing en inzicht - alle vraagtypen komen aan bod. Onze AI geeft persoonlijke feedback op elke vraag, zodat leerlingen precies weten waar ze staan en hoe ze zich kunnen verbeteren.',
      image: '/images/examenvraag.png',
      bgColor: 'from-pink-100 to-purple-100'
    }
  ];

  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedImage, setSelectedImage] = useState<{src: string, alt: string, title: string} | null>(null);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % carouselItems.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + carouselItems.length) % carouselItems.length);
  };

  const openImageModal = (item: typeof carouselItems[0]) => {
    setSelectedImage({
      src: item.image,
      alt: item.title,
      title: item.title
    });
  };

  const closeImageModal = () => {
    setSelectedImage(null);
  };

  // Keyboard support voor modal
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && selectedImage) {
        closeImageModal();
      }
    };

    if (selectedImage) {
      document.addEventListener('keydown', handleKeyDown);
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [selectedImage]);
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-300 rounded-full opacity-10 animate-float" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-300 rounded-full opacity-10 animate-float" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-indigo-300 rounded-full opacity-5 animate-float" style={{ animationDelay: '4s' }} />
      </div>

      {/* Hero Section */}
      <div className="relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            {/* Status Badge */}
            {/* Badge removed per user request */}
            
            {/* Main Heading */}
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.8 }}
              className="text-5xl md:text-7xl font-bold text-gray-900 mb-8"
            >
              <span className="text-purple-600">LeerLab:</span>
              <br />
              <span className="text-gray-900">Transformeer simpel je</span>
              <br />
              <span className="text-gray-900">leercontent in interactieve</span>
              <br />
              <span className="text-gray-900">leerervaringen</span>
            </motion.h1>
            
            {/* Subtitle */}
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="text-xl md:text-2xl text-gray-600 mb-12 max-w-4xl mx-auto leading-relaxed"
            >
              ✨ <span className="font-medium text-gray-700">Snel en gratis met de magie van AI</span> ✨
            </motion.p>

            {/* Enhanced CTA Button - Centered */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.8 }}
              className="flex flex-col items-center gap-4 mb-20"
            >
              <Link
                href="/builder"
                className="group inline-flex items-center px-12 py-6 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xl rounded-2xl shadow-2xl hover:from-purple-700 hover:to-indigo-700 hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300"
              >
                Start direct met bouwen
              </Link>
            </motion.div>

            {/* Voorbeeld Sectie */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 0.8 }}
              className="max-w-6xl mx-auto"
            >
              <h3 className="text-3xl md:text-4xl font-extrabold text-purple-700 text-center mb-8">Voorbeeld</h3>

              <div className="flex items-center justify-center gap-6 md:gap-10">
                {/* Linker Afbeelding - Download Word */}
                <a
                  href="/assets/marktvormen.docx"
                  download
                  className="group relative w-full max-w-md"
                  aria-label="Download marktvormen.docx als Word-document"
                >
                  <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-purple-200 bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 shadow-lg transition-all duration-300 group-hover:shadow-2xl group-hover:-translate-y-1 relative">
                    {/* Image placeholder – replace file in public/images when ready */}
                    <img
                      src="/images/voorbeeld-ouderwets.png"
                      alt="Voorbeeld: ouderwets leermateriaal"
                      className="absolute inset-0 w-full h-full object-cover"
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
                    />
                    <div className="absolute inset-0 bg-purple-600/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-white/80 text-purple-700 font-semibold px-4 py-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity">
                      Klik om te downloaden
                    </div>
                  </div>
                  <div className="mt-3 text-center font-semibold text-purple-700">ouderwets leermateriaal</div>
                </a>

                {/* Pijl */}
                <div className="hidden md:flex items-center justify-center">
                  <ArrowRight className="w-12 h-12 text-purple-500" />
                </div>

                {/* Rechter Afbeelding - Externe Website */}
                <a
                  href={process.env.NEXT_PUBLIC_LEERLAB_URL || 'https://leerlab.app'}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative w-full max-w-md"
                  aria-label="Open LeerLab voorbeeldwebsite in nieuw tabblad"
                >
                  <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-purple-200 bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 shadow-lg transition-all duration-300 group-hover:shadow-2xl group-hover:-translate-y-1 relative">
                    {/* Image placeholder – replace file in public/images when ready */}
                    <img
                      src="/images/voorbeeld-leerlab.jpg"
                      alt="Voorbeeld: LeerLab met interactief leermateriaal"
                      className="absolute inset-0 w-full h-full object-cover"
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
                    />
                    <div className="absolute inset-0 bg-purple-600/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-white/80 text-purple-700 font-semibold px-4 py-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity">
                      Klik om te openen
                    </div>
                  </div>
                  <div className="mt-3 text-center font-semibold text-purple-700">leerlab met interactief leermateriaal</div>
                </a>
              </div>
            </motion.div>

            {/* Pijl naar beneden */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2, duration: 0.8 }}
              className="flex justify-center mt-16 mb-12"
            >
              <div className="flex flex-col items-center">
                <ChevronDown className="w-8 h-8 text-purple-500 animate-bounce" />
                <ChevronDown className="w-8 h-8 text-purple-400 animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </motion.div>

            {/* Carrousel Sectie */}
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.4, duration: 0.8 }}
              className="max-w-6xl mx-auto mb-20"
            >
              <h3 className="text-3xl md:text-4xl font-extrabold text-purple-700 text-center mb-12">Wat kun je allemaal maken?</h3>
              
              <div className="relative">
                {/* Carrousel Container */}
                <div className="overflow-hidden rounded-3xl bg-white/60 backdrop-blur-sm shadow-2xl border border-purple-200">
                  <div 
                    className="flex transition-transform duration-500 ease-in-out"
                    style={{ transform: `translateX(-${currentSlide * 100}%)` }}
                  >
                    {carouselItems.map((item, index) => (
                      <div key={item.id} className="w-full flex-shrink-0">
                        <div className="flex flex-col md:flex-row items-center p-8 md:p-12">
                          {/* Afbeelding */}
                          <div className="w-full md:w-1/2 mb-6 md:mb-0 md:pr-8">
                            <div 
                              className={`group aspect-[16/10] rounded-2xl bg-gradient-to-br ${item.bgColor} shadow-lg border border-purple-100 overflow-hidden relative cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1`}
                              onClick={() => openImageModal(item)}
                            >
                              <img
                                src={item.image}
                                alt={item.title}
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-purple-600/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-white/90 text-purple-700 font-semibold px-4 py-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity">
                                Klik om de afbeelding te vergroten
                              </div>
                            </div>
                          </div>
                          
                          {/* Content */}
                          <div className="w-full md:w-1/2 text-center md:text-left">
                            <h4 className="text-2xl md:text-3xl font-bold text-purple-800 mb-6">{item.title}</h4>
                            <p className="text-lg text-gray-700 leading-relaxed">{item.description}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Navigatie Buttons */}
                <button
                  onClick={prevSlide}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/80 backdrop-blur-sm border border-purple-200 rounded-full shadow-lg hover:bg-white hover:shadow-xl transition-all duration-300 flex items-center justify-center group"
                >
                  <ChevronLeft className="w-6 h-6 text-purple-600 group-hover:text-purple-800" />
                </button>
                
                <button
                  onClick={nextSlide}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/80 backdrop-blur-sm border border-purple-200 rounded-full shadow-lg hover:bg-white hover:shadow-xl transition-all duration-300 flex items-center justify-center group"
                >
                  <ChevronRight className="w-6 h-6 text-purple-600 group-hover:text-purple-800" />
                </button>

                {/* Dots indicatie */}
                <div className="flex justify-center mt-6 space-x-2">
                  {carouselItems.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentSlide(index)}
                      className={`w-3 h-3 rounded-full transition-all duration-300 ${
                        index === currentSlide 
                          ? 'bg-purple-600 w-8' 
                          : 'bg-purple-300 hover:bg-purple-400'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Final CTA Section */}
      <div className="py-24 bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-800 relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="pointer-events-auto select-text"
            style={{ pointerEvents: 'auto', userSelect: 'text' }}
          >
            <h2 className="text-4xl md:text-6xl font-bold text-white mb-6 select-text">
              Klaar om te beginnen?
            </h2>
            <p className="text-xl md:text-2xl text-purple-100 mb-12 max-w-2xl mx-auto select-text">
              Maak je eerste interactieve leeromgeving in minder dan 5 minuten!
            </p>
            
            <Link
              href="/builder"
              className="group inline-flex items-center px-16 py-8 bg-white text-purple-700 font-bold text-2xl rounded-3xl shadow-2xl hover:bg-purple-50 hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 relative z-20 pointer-events-auto"
              style={{ pointerEvents: 'auto' }}
            >
              <svg className="w-8 h-8 mr-4 group-hover:rotate-12 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Begin met bouwen!
            </Link>

            <div className="mt-8 text-purple-200 text-lg select-text">
              ✨ Gratis te gebruiken • 🚀 Direct beginnen • 🎯 Geen account vereist
            </div>
          </motion.div>
        </div>
      </div>

      {/* Afbeelding Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={closeImageModal}
        >
          <div 
            className="relative max-w-6xl max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sluit knop */}
            <button
              onClick={closeImageModal}
              className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/90 hover:bg-white rounded-full shadow-lg flex items-center justify-center transition-all duration-200 hover:shadow-xl"
            >
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
            {/* Afbeelding */}
            <div className="p-6">
              <img
                src={selectedImage.src}
                alt={selectedImage.alt}
                className="w-full h-auto max-h-[80vh] object-contain rounded-lg"
              />
              <div className="mt-4 text-center">
                <h3 className="text-xl font-bold text-purple-800">{selectedImage.title}</h3>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
