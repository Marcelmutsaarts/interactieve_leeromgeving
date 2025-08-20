# LeerLab Audio Files

Deze directory bevat alle audio feedback bestanden voor LeerLab.

## 🎵 Memory Game Sounds

### Gekozen sounds voor Memory Game implementatie:

1. **card-flip.mp3** - "Dealing Card" by f4ngy (UPDATED: korter gemaakt)
   - Duration: ~0.4s (ingekort)
   - License: Attribution 4.0  
   - URL: https://freesound.org/people/f4ngy/sounds/240777/
   - Usage: Card flip animation geluid

2. **success.wav** - "Positive Blip Effect" by CogFireStudios
   - Duration: 3s
   - License: CC0 (volledig vrij)
   - URL: https://freesound.org/people/CogFireStudios/sounds/531512/
   - Usage: Successful card match geluid

3. **error.wav** - "Error.wav" by Autistic Lucario  
   - Duration: 0.285s
   - License: Attribution 4.0
   - URL: https://freesound.org/people/Autistic%20Lucario/sounds/142608/
   - Usage: Mismatch tussen kaarten

4. **victory.mp3** - "Success Resolution Video Game Fanfare" by FunWithSound
   - Duration: 8s  
   - License: Attribution 4.0
   - URL: https://freesound.org/people/FunWithSound/sounds/456968/
   - Usage: Level completion celebration

5. **Countdown.wav** - Countdown beep (NEW!)
   - Duration: ~0.2s
   - License: Varies
   - Usage: 3-2-1 countdown beeps

6. **Failure.wav** - Failure/Game Over sound (NEW!)
   - Duration: ~3-4s
   - License: Varies  
   - Usage: Time up/game over scenario

7. **start.wav** - Game Start sound (NEW!)
   - Duration: ~2s
   - License: Varies
   - Usage: START! moment na countdown

## 📋 TODO: Download Instructions

1. Download alle 4 sounds van de bovenstaande URLs
2. Converteer naar .wav format indien nodig
3. Plaats bestanden in deze directory met exacte namen hierboven
4. Test audio feedback in Memory Game

## 🔊 Technical Notes

- Alle sounds worden geladen via AudioManager singleton
- Throttling van 100ms voorkomt audio spam
- Graceful fallback als sounds niet beschikbaar zijn
- Browser autoplay restrictions worden automatisch afgehandeld 