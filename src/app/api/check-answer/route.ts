import { NextRequest, NextResponse } from 'next/server';

interface AnswerCheckRequest {
  question: string;
  correctAnswer: string;
  userAnswer: string;
  educationLevel?: string;
}

interface AnswerCheckResponse {
  isCorrect: boolean;
  score: number; // 0-100
  feedback: string;
  explanation?: string;
}

export async function POST(request: NextRequest) {
  console.log('🎯 /api/check-answer - Request received');
  
  let question = '';
  let correctAnswer = '';
  let userAnswer = '';
  let educationLevel = 'middelbaar';
  
  try {
    console.log('📥 Parsing request body...');
    const body: AnswerCheckRequest = await request.json();
    question = body.question;
    correctAnswer = body.correctAnswer;
    userAnswer = body.userAnswer;
    educationLevel = body.educationLevel || 'middelbaar';
    
    console.log('✅ Request parsed successfully:', {
      questionLength: question?.length || 0,
      answerLength: correctAnswer?.length || 0,
      userAnswerLength: userAnswer?.length || 0,
      educationLevel
    });

    if (!question || !correctAnswer || !userAnswer) {
      console.error('❌ Missing required fields:', { 
        hasQuestion: !!question, 
        hasCorrectAnswer: !!correctAnswer, 
        hasUserAnswer: !!userAnswer 
      });
      return NextResponse.json(
        { error: 'Vraag, correct antwoord en gebruikersantwoord zijn vereist' }, 
        { status: 400 }
      );
    }

    // 🔑 Check API key
    if (!process.env.OPENROUTER_API_KEY) {
      console.error('❌ No OPENROUTER_API_KEY found in environment!');
      return NextResponse.json(
        { error: 'API configuratie ontbreekt' }, 
        { status: 500 }
      );
    }
    console.log('✅ OpenRouter API key is available');

    // 🤖 AI Prompt voor uitgebreide docent feedback
    const prompt = `Je bent een enthousiaste en ondersteunende docent die leerlingen helpt leren op ${educationLevel} niveau. Je geeft altijd uitgebreide, vriendelijke en inhoudelijke feedback van ongeveer een hele alinea.

VRAAG: "${question}"
CORRECT ANTWOORD: "${correctAnswer}"
LEERLING ANTWOORD: "${userAnswer}"

Beoordeel het antwoord van de leerling volgens deze criteria:
- Is de kern van het antwoord correct?
- Zijn de belangrijkste concepten aanwezig?
- Accepteer verschillende formuleringen (bijv. "40 weken" = "veertig weken" = "ongeveer 9 maanden")
- Accepteer spelfouten en kleine taalfouten
- Geef punten voor gedeeltelijk correcte antwoorden

FEEDBACK STRUCTUUR (altijd een hele alinea):
1. Begin ALTIJD met: "Je scoort hier [X] punten!"
2. Leg uit waarom deze score
3. Geef inhoudelijke context en verdieping
4. Voor correcte antwoorden: extra interessante feiten of context
5. Voor incorrecte antwoorden: wat er beter kan en waarom het juiste antwoord klopt
6. Eindig met bemoediging of vervolgvraag

FEEDBACK REGELS:
- Wees ALTIJD vriendelijk en positief
- Maak het een VOLLEDIGE alinea (5-8 zinnen)
- Gebruik emoji's om het vrolijk te maken
- Geef altijd educatieve verdieping
- Begin altijd met de score

Geef ALLEEN een JSON response terug in dit exacte format:
{
  "isCorrect": true/false,
  "score": 0-100,
  "feedback": "Uitgebreide alinea feedback die begint met score en doorloopt naar inhoudelijke uitleg (5-8 zinnen)",
  "explanation": "Extra interessante achtergrondinformatie"
}

Scoring:
- 80-100: Volledig correct → isCorrect: true
- 60-79: Grotendeels correct → isCorrect: true  
- 40-59: Gedeeltelijk correct → isCorrect: false
- 0-39: Incorrect → isCorrect: false

VOORBEELDEN van uitgebreide feedback:
✅ Score 100: "Je scoort hier 100 punten! 🎉 Uitstekend, je hebt het precies goed - een zwangerschap duurt inderdaad gemiddeld 40 weken. Dit is een fundamenteel gegeven in de verloskunde en wordt gerekend vanaf de eerste dag van de laatste menstruatie (LMP). Interessant om te weten is dat deze 40 weken eigenlijk verdeeld zijn in drie trimesters van elk ongeveer 13 weken, waarbij elk trimester zijn eigen belangrijke ontwikkelingen heeft. De eerste 2 weken reken je eigenlijk nog niet als 'echt zwanger' omdat de bevruchting dan nog moet plaatsvinden. Wist je dat slechts ongeveer 5% van de baby's precies op de uitgerekende datum geboren wordt? 👶"

❌ Score 30: "Je scoort hier 30 punten. 💪 Goed geprobeerd, maar het klopt helaas niet helemaal! Een zwangerschap duurt niet 5 maanden, maar gemiddeld 40 weken - dat is ongeveer 9 maanden of preciezer 280 dagen. Je zat er met 5 maanden best dichtbij (want 5 maanden zou ongeveer 20-22 weken zijn), maar het verschil is belangrijker dan je denkt. Die extra weken zijn cruciaal voor de longen van de baby om volledig te rijpen. Baby's die te vroeg geboren worden (voor 37 weken) hebben vaak extra zorg nodig. Probeer te onthouden: 40 weken = 9 maanden = standaard zwangerschapsduur. Volgende keer lukt het vast beter! 🌟"

Maak altijd een volledige, informatieve alinea!`;

    // 🚀 Call OpenRouter API
    console.log('🤖 Calling OpenRouter API...');
    const openRouterPayload = {
      model: 'openai/gpt-oss-120b',
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 500
    };
    
    console.log('📦 OpenRouter payload:', {
      model: openRouterPayload.model,
      messageLength: prompt.length,
      temperature: openRouterPayload.temperature,
      maxTokens: openRouterPayload.max_tokens
    });

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'X-Title': 'LeerLab Answer Checker',
      },
      body: JSON.stringify(openRouterPayload)
    });

    console.log('📡 OpenRouter response status:', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('❌ OpenRouter API error:', {
        status: response.status,
        statusText: response.statusText,
        body: errorBody
      });
      throw new Error(`OpenRouter API error: ${response.status} ${response.statusText} - ${errorBody}`);
    }

    const data = await response.json();
    console.log('📊 OpenRouter response data:', {
      hasChoices: !!data.choices,
      choicesLength: data.choices?.length || 0,
      hasFirstChoice: !!data.choices?.[0],
      hasMessage: !!data.choices?.[0]?.message,
      hasContent: !!data.choices?.[0]?.message?.content
    });
    
    const aiResponse = data.choices[0]?.message?.content;

    if (!aiResponse) {
      console.error('❌ No AI response content:', data);
      throw new Error('No response from AI');
    }
    
    console.log('🤖 AI response received, length:', aiResponse.length);

    // 🔍 Parse AI response (remove any markdown formatting)
    let cleanResponse = aiResponse.trim();
    if (cleanResponse.startsWith('```json')) {
      cleanResponse = cleanResponse.replace(/```json\n?/, '').replace(/\n?```$/, '');
    }
    if (cleanResponse.startsWith('```')) {
      cleanResponse = cleanResponse.replace(/```\n?/, '').replace(/\n?```$/, '');
    }

    console.log('🔍 AI Raw Response:', aiResponse.substring(0, 200) + '...');
    console.log('🧹 Cleaned Response:', cleanResponse.substring(0, 200) + '...');

    let result: AnswerCheckResponse;
    try {
      result = JSON.parse(cleanResponse);
    } catch (parseError) {
      console.error('❌ JSON Parse Error:', parseError);
      console.error('🔍 Failed to parse:', cleanResponse);
      throw new Error(`Failed to parse AI response as JSON: ${parseError}`);
    }

    // ✅ Validate response structure
    if (typeof result.isCorrect !== 'boolean' || 
        typeof result.score !== 'number' || 
        typeof result.feedback !== 'string') {
      throw new Error('Invalid AI response format');
    }

    // 📊 Log for debugging
    console.log('✅ AI Answer Check SUCCESS:', {
      question: question.substring(0, 50) + '...',
      userAnswer: userAnswer.substring(0, 50) + '...',
      score: result.score,
      isCorrect: result.isCorrect,
      feedbackLength: result.feedback.length
    });

    console.log('🎉 Answer check completed successfully!');
    return NextResponse.json(result);

  } catch (error) {
    console.error('❌ Answer check error:', error);
    console.error('🔍 Full error details:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : 'No stack trace',
      question: question?.substring(0, 50) || 'undefined',
      userAnswer: userAnswer?.substring(0, 50) || 'undefined',
      hasApiKey: !!process.env.OPENROUTER_API_KEY,
      timestamp: new Date().toISOString()
    });
    
    // 🔄 Fallback response when AI fails
    return NextResponse.json({
      isCorrect: false,
      score: 50,
      feedback: '⚠️ AI docent tijdelijk niet beschikbaar - er ging iets mis met de uitgebreide beoordeling. Probeer het later opnieuw voor volledige feedback met context en verdieping! 🤖✨',
      explanation: 'De AI service heeft een probleem ondervonden. Je antwoord werd niet volledig beoordeeld.'
    });
  }
} 