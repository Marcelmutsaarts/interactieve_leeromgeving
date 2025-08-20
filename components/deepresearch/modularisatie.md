Modularisatie van grote componenten (zoals StudentInterface.tsx)
Doel: Verbeter de onderhoudbaarheid van de codebase door grote React-componenten op te splitsen in kleinere, herbruikbare modules. StudentInterface.tsx is een voorbeeld van een component dat erg groot is (~5600 lijnen code) en momenteel meerdere verantwoordelijkheden combineert (navigatie, weergave van verschillende activiteittypes, state management, etc.). Het modulair maken houdt in dat we elke activiteitweergave (theorie, quiz, flashcards, oefening, spel, ...) in een eigen componentbestand onderbrengen en gemeenschappelijke logica scheiden. Dit leidt tot overzichtelijkere code, bevordert hergebruik, en maakt het eenvoudiger voor een AI-assistent of ontwikkelaar om aanpassingen door te voeren per onderdeel.
Stappenplan
Analyseer StudentInterface.tsx: Bekijk de structuur van dit component om logische deelcomponenten te identificeren. In de huidige implementatie worden verschillende innerlijke componenten/functies gedefinieerd, zoals TheoryActivity, QuizActivity, FlashcardsActivity, ExerciseActivity, enz., binnen dezelfde file
GitHub
. Ook handelt StudentInterface de weergave van zowel het startscherm (lijst van activiteiten) als de inhoudtabs van elke activiteit. Noteer de prop-types en state die elk deel gebruikt:
Navigatie/Home UI: Bovenbalk met knoppen (bv. terug, home), lijst van activiteiten (met titels, iconen, etc.), progressiebalk of -cirkels voor voltooiing.
Activiteit-weergaven: Voor elk type activiteit is er een eigen renderlogica:
Theorie: maakt gebruik van TheoryContentRenderer en toont tekstuele uitleg.
Quiz: bevat state voor huidige vraag, geselecteerde antwoorden, resultaten berekenen
GitHub
GitHub
.
Flashcards: beheert verschillende flashcard-modi (study, practice, etc.) en animaties.
Exercise (oefenopgaven) en eventueel andere (MemoryGame, EscapeRoom) als die bestaan.
Gemeenschappelijke props: Kleuren (primaryColor, secondaryColor, textColor), en callbacks zoals onContentBlockFeedback, etc., worden nu vanuit StudentInterface naar de innerlijke componenten doorgegeven
GitHub
.
Nieuwe componentbestanden aanmaken: Maak voor iedere activiteit een afzonderlijke component in de map components/activities/. Bijvoorbeeld:
components/activities/TheoryActivity.tsx
components/activities/QuizActivity.tsx
components/activities/FlashcardsActivity.tsx
components/activities/ExerciseActivity.tsx (of specifieke naam als “OefeningActivity” indien gewenst in het Nederlands, maar consistentie met Engels is prima)
Eventueel MemoryGameActivity.tsx, EscapeRoomActivity.tsx als zulke types bestaan.
Elke van deze bestanden zal een React functionele component exporteren die verantwoordelijk is voor alleen de weergave en logica van die activiteit. Kopieer de inhoud uit StudentInterface.tsx van de corresponderende innerlijke functie naar het nieuwe bestand en pas het aan in de context van een zelfstandig component.
Definieer duidelijke props voor elke nieuwe component: Gebruik waar mogelijk een uniforme interface voor de props. In types/index.ts is bijvoorbeeld ActivityComponentProps gedefinieerd
GitHub
 met velden content, customization, onComplete, etc. We kunnen dit gebruiken om consistentie te behouden:
Laat elke activiteitcomponent ten minste de activiteitsspecifieke content verwachten (bijv. de quizvragen, flashcard kaarten, etc.) en een onComplete callback die wordt aangeroepen zodra de activiteit klaar is.
Voorzie indien nodig extra props voor styling (primaryColor, secondaryColor, textColor) of functionaliteit (bijv. onFlashcardFeedback voor flashcards feedbackknoppen) – maar beperk deze tot wat de component echt nodig heeft. Grote kans is dat kleuren en algemene info via context of hogere component kan, maar voorlopig is het prima deze als prop door te geven net als nu
GitHub
.
Bijvoorbeeld voor QuizActivity:
tsx
Kopiëren
import { QuizContent, QuizQuestion } from '../../types';
interface QuizActivityProps {
  content: QuizContent;
  onComplete?: (score: number) => void;
  primaryColor?: string;
  secondaryColor?: string;
  textColor?: 'white' | 'black';
}
export function QuizActivity({ content, onComplete, primaryColor = '#7C3AED', secondaryColor = '#4F46E5', textColor = 'white' }: QuizActivityProps) {
  const questions = content.questions;
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);
  // ... (quiz logica zoals in de originele code)
  const score = calculateScore(); // aantal goede antwoorden
  if (showResults) {
    // Roep onComplete aan als de quiz voltooid is
    onComplete?.(score);
    // ... render resultaten UI
  }
  // ... render huidige vraag UI
}
Het idee is dat StudentInterface straks deze component kan aanroepen als <QuizActivity content={activity.content} onComplete={...} primaryColor={...} />. De component zelf houdt geen globale state bij, alleen interne state voor de quizverloop, en meldt bij voltooiing het resultaat terug omhoog.
Implementeer onComplete callbacks en vervang directe state-mutaties: Voorheen markeerde StudentInterface een activiteit als voltooid door setCompletedActivities aan te roepen in de functie markActivityComplete(index)
GitHub
GitHub
, maar dit gebeurde niet altijd vanuit de activiteit zelf (in de quiz-code werd bijvoorbeeld niets aangeroepen na voltooiing behalve het tonen van de uitslag). We gaan nu gebruikmaken van de onComplete callback:
Breid StudentInterface (of een hoger context) uit met een functie handleActivityComplete(activityIndex, score) die zowel de UI-progress bijwerkt (setCompletedActivities) als de nieuwe loggingfunctie aanroept (uit deel 1). Deze functie weet het huidig environment Id, activiteit Id/type en kan de score en tijd doorgeven.
Geef deze handleActivityComplete mee aan de activiteitcomponent als prop onComplete. Bijvoorbeeld:
tsx
Kopiëren
// In StudentInterface.tsx render logic, bij laden van een activiteit-tab:
{currentTab !== 'home' && activity && (
  <QuizActivity 
    content={activity.content as QuizContent} 
    primaryColor={primaryColor}
    secondaryColor={secondaryColor}
    textColor={normalizedTextColor}
    onComplete={(score) => handleActivityComplete(currentTab as number, score)}
  />
)}
Hier wordt bij afronding automatisch de callback aangeroepen. Implementeer handleActivityComplete zodanig dat:
setCompletedActivities(prev => new Set([...prev, activityIndex])); wordt uitgevoerd om lokaal de activiteit als voltooid te markeren (voor visuele feedback, bv. vinkjes of vooruitgangsbalk).
logActivityResult(environment.id, activity.activityId || activity.type, playerName, score, maxScore, timeSpent) wordt aangeroepen met de juiste parameters voor persistente registratie (gebruik makend van de in stap 1 gemaakte functie). Tip: activity.activityId is de identifier van het activiteittype (bv. "quiz"), oftewel ActivityDefinition.id. In sommige bestaande code wordt activity.type gebruikt voor het type
GitHub
 – zorg dat je de juiste waarde doorgeeft die overeenkomt met de registry.
Eventueel andere acties, zoals navigeren terug naar home of een melding tonen, indien gewenst.
Verplaats gemeenschappelijke UI-elementen naar aparte componenten (optioneel): Naast activiteit-specifieke modules, kun je ook overwegen om de algemene delen van StudentInterface op te splitsen:
Maak bijvoorbeeld een ActivityList component voor de weergave van de activiteitenkaartjes op het home-overzicht (in StudentInterface wordt nu een lijst gerenderd met .map over activities, inclusief iconen en titels
GitHub
GitHub
). Dit kan naar components/activities/ActivityList.tsx met props activities en events onSelectActivity (die switchToTab aanroept).
Een HeaderBar component voor de navigatiebalk met de home-knop, terugknop en eventuele status iconen (klok, gebruikers, trofee-icoon uit de imports
GitHub
). Props: bv. onGoHome, onGoBack, plus styling.
Een aparte ProgressIndicator component als er een algemene voortgangsbalk/cirkel bovenaan staat die X van Y activiteiten voltooid toont. Dit component kan completedCount en totalCount als props nemen en de % uitrekenen. (In StudentInterface wordt de progress als percentage berekend
GitHub
.)
Deze extra modularisaties zijn optioneel binnen deze stap, maar helpen om StudentInterface.tsx verder te ontlasten. Begin in ieder geval met het uitsplitsen van de activiteitcomponenten zelf, aangezien daar de grootste winst zit qua code omvang.
Pas StudentInterface.tsx aan om nieuwe modules te gebruiken: Nu je de nieuwe componenten hebt, vervang de inline definities in StudentInterface.tsx:
Verwijder of comment de interne functies TheoryActivity, QuizActivity, etc. in StudentInterface.tsx – deze zijn nu extern. (Je hoeft de switch-case in ActivityContent niet meer te behouden in zijn huidige vorm.)
Importeer bovenin StudentInterface.tsx de nieuw aangemaakte componenten:
tsx
Kopiëren
import { TheoryActivity } from '../../../../components/activities/TheoryActivity';
import { QuizActivity } from '../../../../components/activities/QuizActivity';
import { FlashcardsActivity } from '../../../../components/activities/FlashcardsActivity';
// etc. voor alle activiteiten
Pas de render-logica aan. Je kunt twee benaderingen kiezen:
Switch-case behouden: Vervang de inhoud van elke case om de externe component te renderen. Bijvoorbeeld, waar eerst case 'quiz' een interne <QuizActivity> retourneerde
GitHub
, doe nu: return <QuizActivity content={activity.content} ... onComplete={(score)=>handleActivityComplete(index, score)} />. Voordeel: minimale logica-wijziging; je blijft de activiteit identificeren via de string in de switch.
Dynamische component mapping: Beter is om de hele switch te elimineren en data-gedreven te maken. Maak bijvoorbeeld een map:
tsx
Kopiëren
const ActivityComponents: Record<string, React.ComponentType<any>> = {
  theory: TheoryActivity,
  quiz: QuizActivity,
  flashcards: FlashcardsActivity,
  exercise: ExerciseActivity,
  // ... eventuele andere types
};
Dan kun je de actieve component als volgt renderen:
tsx
Kopiëren
const ActivityComp = ActivityComponents[activity.type] || null;
return ActivityComp ? 
  <ActivityComp 
    content={activity.content} 
    onComplete={(score) => handleActivityComplete(currentTab, score)}
    primaryColor={primaryColor} secondaryColor={secondaryColor} textColor={normalizedTextColor}
    {...(extra props afhankelijk van type)} 
  /> 
  : <p>Onbekend activiteit type {activity.type}</p>;
Hiermee voorkom je dat je voor elke nieuw type handmatig een case moet toevoegen – volledig in lijn met de data-gedreven architectuur (het registry-principe)
GitHub
GitHub
. Zorg dat de keys overeenkomen met ActivityDefinition.id in de registry (bv. "flashcards", "quiz", etc.).
Bestandsstructuur tip: Alle nieuwe componenten kun je groeperen in de folder components/activities. Als dat overzichtelijk blijft is dat prima. Als sommige activiteiten complex zijn (bijv. Flashcards heeft meerdere sub-modi), kun je overwegen een subfolder te maken: components/activities/flashcards/FlashcardsActivity.tsx plus extra hulpfiles. Voor nu is één file per activiteit voldoende.
Oude code opschonen: Nadat StudentInterface.tsx is omgezet:
Verwijder de definities van de activiteit functies binnen StudentInterface.tsx om dubbele code te voorkomen. Ook de ActivityContent functie (de switch) kun je verwijderen als je de mapping-benadering hebt gekozen, of versimpelen tot minimale logic die eventueel fallback toont voor onbekende types.
Verwijder ongebruikte imports (controleer of bv. TheoryContentRenderer nu direct in TheoryActivity.tsx wordt gebruikt; als StudentInterface het niet meer nodig heeft, haal die import weg).
Check of de props onContentBlockFeedback, regeneratingBlocks etc. nog correct doorgegeven worden. Voor de theorie-activiteit en flashcards werden deze gebruikt voor feedbackfunctionaliteit in preview mode. Nu TheoryActivity en FlashcardsActivity aparte components zijn, moeten ze die props direct krijgen vanuit StudentInterface (of via context). Pas de prop-drilling aan: bijvoorbeeld <FlashcardsActivity ... regeneratingBlocks={regeneratingBlocks} onFlashcardFeedback={...} /> zodat niets verloren gaat. Verwijder ook de tijdelijke opmerkingen (// 🗑️ FIX:) als die stukken inmiddels verwerkt zijn.
Hercontroleer duplicaten: Soms ontstaat in zo’n refactor wat dubbele code (bijv. dezelfde kleur styling logica in meerdere componenten). Overweeg dergelijke duplicatie te verminderen door util-functies (zoals getUIColors) centraal te houden in lib/color-utils en vanuit de nieuwe components te gebruiken i.p.v. opnieuw te definiëren.
Test- en controleadviezen:
Compilation en linting: Eerst zorg je dat de app weer compileert. Run npm run dev en los alle compile errors op (meestal import-paths of props mismatches). Controleer dat er geen TypeScript fouten zijn en dat alle nieuwe componenten correct getypeerd zijn.
Visuele regressie: Start de applicatie in de browser en doorloop alle functionaliteiten:
De startpagina met de lijst van activiteiten moet er hetzelfde uitzien als voorheen. Klik op elke activiteit en controleer of de content verschijnt en werkt (quiz doorlopen, flashcards flippen, etc.). Het gedrag en design zou identiek moeten zijn aan voor de refactor.
Test vooral de punten waar data van parent naar child ging: bijvoorbeeld werken de feedbackknoppen in Theorie nog? (Die gebruiken onContentBlockFeedback prop). Werkt de navigatie terug naar home? (Bij voltooien kan je ervoor kiezen automatisch terug te keren of de gebruiker zelf te laten klikken).
Functionaliteit van onComplete: Verifieer dat bij het voltooien van een activiteit nu alles gebeurt wat moet:
In de UI: de voortgang (bijv. teller of checkmark) wordt bijgewerkt doordat completedActivities in state is geüpdatet. Als je terugkeert naar het startscherm, zie je mogelijk een vinkje of een andere indicatie naast de betreffende activiteit.
In de backend: dankzij integratie met deel 1, zou nu direct een log-entry aangemaakt zijn. Controleer wederom de netwerkcalls of database om te zien of het ook daadwerkelijk is gelogd zodra je een quiz/game afrondt.
Edge cases: Klikken tussen tabs (activiteiten) snel achter elkaar – blijft alles functioneren? Herstart een quiz via de "Opnieuw proberen" knop en kijk of de state netjes reset (de code in de nieuwe module moet dat net zo doen als ervoor
GitHub
).
Andere grote componenten: Als voorbeeld hebben we StudentInterface herwerkt. Inventariseer of er andere grote bestanden in het project zijn (bijv. builder-gerelateerde components) die dezelfde aanpak kunnen gebruiken. Hoewel niet direct gevraagd, kun je bijvoorbeeld kijken naar BuilderPreview.tsx of andere >1000-lijn componenten. Test ook na eventuele verdere modularisatie dat alle onderdelen samen blijven werken.
Na deze modularisatie is StudentInterface.tsx veel overzichtelijker: het coördineert hoofdzakelijk de navigatie en data-doorstroming, terwijl de gedetailleerde UI en logica van elke activiteit in eigen componenten zit. Dit maakt toekomstige uitbreidingen eenvoudiger. Een nieuwe activiteit toevoegen vereist nu bijvoorbeeld:
Toevoegen van een nieuwe ActivityDefinition in de registry (data-gedreven, zie documentatie) en een bijbehorende nieuwe component in components/activities/.
In StudentInterface (of de mapping) deze nieuwe component registreren, zonder dat je in een monolithische file hoeft te rommelen.