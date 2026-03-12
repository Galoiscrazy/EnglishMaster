'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Volume2, RotateCcw, ThumbsUp, ThumbsDown, Meh } from 'lucide-react';

interface FlashCard {
  word: string;
  phonetic: string;
  definitionEn: string;
  definitionCn: string;
  exampleSentence: string;
  contextNote: string;
}

export default function VocabularyPage() {
  const [cards, setCards] = useState<FlashCard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ reviewed: 0, correct: 0, total: 0 });

  useEffect(() => {
    loadCards();
  }, []);

  async function loadCards() {
    setLoading(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_exercises',
          data: {
            skillType: 'vocabulary',
            level: 'B1',
            weakAreas: ['daily conversation', 'idioms', 'academic words'],
          },
        }),
      });
      const data = await res.json();
      const generated = Array.isArray(data) ? data : data.exercises || data.cards || [];
      setCards(generated);
      setStats((s) => ({ ...s, total: generated.length }));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function speakWord(text: string) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.85;
    speechSynthesis.speak(utterance);
  }

  function handleRate(quality: number) {
    setStats((s) => ({
      ...s,
      reviewed: s.reviewed + 1,
      correct: quality >= 3 ? s.correct + 1 : s.correct,
    }));

    // Record exercise result
    fetch('/api/exercises', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        exerciseResult: {
          skillType: 'vocabulary',
          exerciseType: 'flashcard',
          score: quality * 20,
          timeSpent: 10,
        },
      }),
    });

    setFlipped(false);
    if (currentIndex < cards.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      // Finished all cards
      setCurrentIndex(0);
    }
  }

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">AI 正在生成词汇卡片...</span>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground mb-4">没有可用的词汇卡片</p>
        <Button onClick={loadCards}>重新生成 Regenerate</Button>
      </div>
    );
  }

  const card = cards[currentIndex];

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">词汇练习</h1>
          <p className="text-muted-foreground">Vocabulary Flashcards</p>
        </div>
        <Badge variant="outline">
          {currentIndex + 1} / {cards.length}
        </Badge>
      </div>

      {/* Stats */}
      <div className="flex gap-4 text-sm">
        <span>已复习: {stats.reviewed}</span>
        <span className="text-green-600">记住: {stats.correct}</span>
      </div>

      {/* Flashcard */}
      <Card
        className="min-h-[300px] cursor-pointer transition-all hover:shadow-lg"
        onClick={() => setFlipped(!flipped)}
      >
        <CardContent className="flex flex-col items-center justify-center p-8 min-h-[300px]">
          {!flipped ? (
            <>
              <p className="text-4xl font-bold mb-4">{card.word}</p>
              {card.phonetic && (
                <p className="text-lg text-muted-foreground mb-4">{card.phonetic}</p>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  speakWord(card.word);
                }}
              >
                <Volume2 className="h-5 w-5" />
              </Button>
              <p className="text-sm text-muted-foreground mt-4">点击翻转 Click to flip</p>
            </>
          ) : (
            <div className="text-center space-y-3 w-full">
              <p className="text-2xl font-bold text-primary">{card.word}</p>
              <p className="text-sm">{card.definitionEn}</p>
              <p className="text-sm font-medium">{card.definitionCn}</p>
              {card.exampleSentence && (
                <div className="p-3 bg-muted rounded-lg text-sm">
                  <p className="italic">&ldquo;{card.exampleSentence}&rdquo;</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakWord(card.exampleSentence);
                    }}
                  >
                    <Volume2 className="h-3 w-3 mr-1" /> 朗读例句
                  </Button>
                </div>
              )}
              {card.contextNote && (
                <p className="text-xs text-muted-foreground">{card.contextNote}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rating buttons (show when flipped) */}
      {flipped && (
        <div className="flex justify-center gap-4">
          <Button variant="outline" className="flex-1" onClick={() => handleRate(1)}>
            <ThumbsDown className="h-4 w-4 mr-2 text-red-500" />
            不认识
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => handleRate(3)}>
            <Meh className="h-4 w-4 mr-2 text-yellow-500" />
            模糊
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => handleRate(5)}>
            <ThumbsUp className="h-4 w-4 mr-2 text-green-500" />
            记住了
          </Button>
        </div>
      )}

      {/* Refresh */}
      <div className="text-center">
        <Button variant="ghost" onClick={loadCards}>
          <RotateCcw className="h-4 w-4 mr-2" />
          换一批 New Cards
        </Button>
      </div>
    </div>
  );
}
