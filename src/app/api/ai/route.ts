import { NextRequest, NextResponse } from 'next/server';
import { askClaude, askClaudeJSON } from '@/lib/claude';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, data } = body;

    switch (action) {
      case 'generate_assessment': {
        const { skillType, difficulty, count } = data;
        return NextResponse.json(
          await generateAssessmentQuestions(skillType, difficulty, count)
        );
      }
      case 'evaluate_writing': {
        const { prompt, text, level } = data;
        return NextResponse.json(
          await evaluateWriting(prompt, text, level)
        );
      }
      case 'evaluate_speaking': {
        const { expectedText, spokenText, level } = data;
        return NextResponse.json(
          await evaluateSpeaking(expectedText, spokenText, level)
        );
      }
      case 'generate_exercises': {
        const { skillType, level, weakAreas } = data;
        return NextResponse.json(
          await generateExercises(skillType, level, weakAreas)
        );
      }
      case 'chat': {
        const { messages, scenario } = data;
        return NextResponse.json(await chat(messages, scenario));
      }
      case 'generate_culture_content': {
        const { topic, level } = data;
        return NextResponse.json(
          await generateCultureContent(topic, level)
        );
      }
      case 'native_expression': {
        const { chinglish } = data;
        return NextResponse.json(await nativeExpression(chinglish));
      }
      case 'generate_learning_plan': {
        const { scores } = data;
        return NextResponse.json(await generateLearningPlan(scores));
      }
      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    console.error('AI API error:', error);
    return NextResponse.json(
      { error: `AI processing failed: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}

async function generateAssessmentQuestions(
  skillType: string,
  difficulty: number,
  count: number
) {
  const cefrLevel =
    difficulty <= 16 ? 'A1' : difficulty <= 33 ? 'A2' : difficulty <= 50 ? 'B1' :
    difficulty <= 67 ? 'B2' : difficulty <= 84 ? 'C1' : 'C2';

  const prompts: Record<string, string> = {
    vocabulary: `Generate ${count} English vocabulary assessment questions at CEFR ${cefrLevel} level for a Chinese learner. Mix of multiple choice (choose the correct meaning) and fill in the blank (complete the sentence). Each question should test understanding, not just memorization.
IMPORTANT: The correctAnswer field MUST be the exact full text of one of the options, NOT a letter.
Return JSON array: [{"id":"v1","type":"multiple_choice","question":"What does 'example' mean?","options":["meaning A","meaning B","meaning C","meaning D"],"correctAnswer":"meaning B","explanation":"...","difficulty":${difficulty}}]`,

    grammar: `Generate ${count} English grammar assessment questions at CEFR ${cefrLevel} level for a Chinese learner. Mix of error correction, fill in the blank, and sentence completion.
IMPORTANT RULES:
- The correctAnswer field MUST be the exact full text of one of the options, NOT a letter.
- NEVER use double quotes inside string values. Use single quotes for quoted text within questions.
- Example question format: 'Choose the correct form: She ___ to school every day.'
Return JSON array: [{"id":"g1","type":"multiple_choice","question":"Choose the correct form: She ___ to school every day.","options":["go","goes","going","gone"],"correctAnswer":"goes","explanation":"Third person singular present tense requires -s ending.","difficulty":${difficulty}}]`,

    reading: `Generate a short English reading passage (150-300 words) at CEFR ${cefrLevel} level, followed by ${count} comprehension questions. Topic should be engaging and culturally relevant.
IMPORTANT: The correctAnswer field MUST be the exact full text of one of the options, NOT a letter.
Return JSON: {"passage":"...","questions":[{"id":"r1","type":"multiple_choice","question":"...","options":["answer A","answer B","answer C","answer D"],"correctAnswer":"answer C","explanation":"..."}]}`,

    writing: `Generate ${count} English writing prompts at CEFR ${cefrLevel} level for a Chinese learner. Topics should be interesting and practical.
Return JSON array: [{"id":"w1","prompt":"...","minWords":50,"maxWords":200,"evaluationCriteria":["grammar","vocabulary","coherence","task_completion"]}]`,

    listening: `Generate ${count} English listening comprehension exercises at CEFR ${cefrLevel} level. Each should include text to be read aloud (TTS) and comprehension questions.
IMPORTANT: The correctAnswer field MUST be the exact full text of one of the options, NOT a letter.
Return JSON array: [{"id":"l1","audioText":"Text to be read by TTS...","speed":"normal","questions":[{"question":"...","options":["answer A","answer B","answer C","answer D"],"correctAnswer":"answer B"}]}]`,

    speaking: `Generate ${count} English speaking assessment tasks at CEFR ${cefrLevel} level for a Chinese learner. Mix of read aloud sentences, describe a situation, and answer questions.
Return JSON array: [{"id":"s1","type":"read_aloud","prompt":"...","referenceText":"...","evaluationFocus":"pronunciation,fluency"}]`,

    culture: `Generate ${count} English culture and social understanding questions at CEFR ${cefrLevel} level for a Chinese learner. Test knowledge of common idioms, social etiquette, cultural references, and appropriate behavior in different situations.
IMPORTANT: The correctAnswer field MUST be the exact full text of one of the options, NOT a letter.
Return JSON array: [{"id":"c1","type":"multiple_choice","question":"...","context":"...","options":["answer A","answer B","answer C","answer D"],"correctAnswer":"answer D","culturalNote":"...","difficulty":${difficulty}}]`,
  };

  const prompt = prompts[skillType];
  if (!prompt) throw new Error(`Unknown skill type: ${skillType}`);

  return await askClaudeJSON(prompt);
}

async function evaluateWriting(
  writingPrompt: string,
  text: string,
  level: string
) {
  return await askClaudeJSON(`You are an expert English writing evaluator for Chinese ESL learners.

Evaluate this writing:
Prompt: "${writingPrompt}"
Student's text: "${text}"
Current level: ${level}

Evaluate on these criteria (score each 0-100):
1. Grammar accuracy
2. Vocabulary range and appropriateness
3. Coherence and organization
4. Task completion
5. Natural expression (vs Chinese-influenced English)

Return JSON:
{
  "overallScore": number,
  "criteria": {"grammar":number,"vocabulary":number,"coherence":number,"taskCompletion":number,"naturalness":number},
  "feedback": "Detailed feedback in Chinese explaining strengths and areas for improvement",
  "corrections": [{"original":"...","corrected":"...","explanation":"..."}],
  "nativeAlternatives": ["More natural ways a native speaker might express key ideas"],
  "cefrLevel": "estimated CEFR level of this writing"
}`);
}

async function evaluateSpeaking(
  expectedText: string,
  spokenText: string,
  level: string
) {
  return await askClaudeJSON(`You are an expert English speaking evaluator for Chinese ESL learners.

Expected text or prompt: "${expectedText}"
What the student said (from speech recognition): "${spokenText}"
Current level: ${level}

Evaluate on these criteria (score each 0-100):
1. Accuracy (how close to expected/appropriate response)
2. Grammar correctness
3. Vocabulary appropriateness
4. Fluency (based on text patterns)
5. Natural expression

Return JSON:
{
  "overallScore": number,
  "criteria": {"accuracy":number,"grammar":number,"vocabulary":number,"fluency":number,"naturalness":number},
  "feedback": "Feedback in Chinese",
  "suggestions": ["Suggestions for improvement"],
  "nativeVersion": "How a native speaker might say this"
}`);
}

async function generateExercises(
  skillType: string,
  level: string,
  weakAreas: string[]
) {
  return await askClaudeJSON(`Generate 5 practice exercises for a Chinese English learner.
Skill: ${skillType}
Level: ${level}
Focus areas: ${weakAreas.join(', ')}

Return exercises in JSON array format with questions, options, correct answers, and explanations.
Each exercise should be practical and engaging.`);
}

async function chat(
  messages: Array<{ role: string; content: string }>,
  scenario: string
) {
  const conversationHistory = messages
    .map((m) => `${m.role}: ${m.content}`)
    .join('\n');

  const response = await askClaude(`You are role-playing in an English conversation practice scenario.
Scenario: ${scenario}

Stay in character. Respond naturally as a native English speaker would.
After your in-character response, add a brief evaluation line starting with "[Feedback]:" noting any grammar or expression issues the student made, and suggesting more natural alternatives.
Keep responses conversational and appropriate length.

Conversation so far:
${conversationHistory}

Respond as your character:`);

  // Split response and feedback
  const feedbackIndex = response.indexOf('[Feedback]:');
  const message = feedbackIndex >= 0 ? response.substring(0, feedbackIndex).trim() : response;
  const feedback = feedbackIndex >= 0 ? response.substring(feedbackIndex + 11).trim() : '';

  return { message, feedback };
}

async function generateCultureContent(topic: string, level: string) {
  return await askClaudeJSON(`Generate an engaging English culture lesson for a Chinese learner at ${level} level.
Topic: ${topic}

Include:
1. Main content explaining the cultural topic (in English, appropriate for the level)
2. Chinese explanation of key concepts
3. Comparison with Chinese culture where relevant
4. Common mistakes Chinese learners make in this cultural context
5. Practical tips for behaving/speaking naturally
6. A short quiz (3-5 questions)

Return JSON:
{
  "title": "...",
  "content": "Main lesson content in English",
  "chineseNotes": "Key explanations in Chinese",
  "culturalComparison": "How this differs from Chinese culture",
  "commonMistakes": ["mistakes Chinese speakers often make"],
  "practicalTips": ["actionable tips"],
  "quiz": [{"question":"...","options":["A","B","C","D"],"correctAnswer":"B","explanation":"..."}]
}`);
}

async function nativeExpression(chinglish: string) {
  return await askClaudeJSON(`A Chinese English learner said: "${chinglish}"

This might be influenced by Chinese thinking patterns. Analyze it and provide:
1. What they probably meant
2. How a native English speaker would naturally say this
3. Why the native version sounds more natural
4. The Chinese thinking pattern that led to this expression

Return JSON:
{
  "original": "${chinglish}",
  "nativeVersions": ["2-3 natural alternatives"],
  "explanation": "Why the original sounds unnatural (in Chinese)",
  "thinkingPattern": "The Chinese thinking pattern behind this (in Chinese)",
  "culturalContext": "When and how to use each native version"
}`);
}

async function generateLearningPlan(
  scores: Record<string, number>
) {
  return await askClaudeJSON(`Based on these English proficiency scores (0-100) for a Chinese learner:
${JSON.stringify(scores, null, 2)}

Generate a personalized 4-week learning plan that:
1. Prioritizes the weakest areas
2. Allocates appropriate time to each skill
3. Includes specific daily tasks
4. Balances skill work with cultural learning
5. Is realistic (30-60 minutes per day)

Return JSON:
{
  "summary": "Brief plan overview in Chinese",
  "weeklyPlans": [
    {
      "week": 1,
      "focus": "Main focus areas",
      "dailyTasks": [
        {"day": "Monday", "tasks": [{"skillType":"vocabulary","title":"...","titleCn":"...","description":"...","estimatedMinutes":15,"exerciseType":"flashcard"}]}
      ]
    }
  ],
  "milestones": ["Week 1: ...", "Week 2: ..."],
  "recommendations": ["Additional tips in Chinese"]
}`);
}
