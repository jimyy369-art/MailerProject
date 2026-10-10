import { Template, CATEGORY_INFO } from '@/types';
import { getAllTemplates, getCategories } from '@/constants/templates';

export interface Suggestion {
  id: string;
  text: string;
  context: string;
  category: string;
}

export function generateTextSuggestions(template: Template): Suggestion[] {
  const suggestions: Suggestion[] = [];
  const catInfo = CATEGORY_INFO[template.category];
  const ctx = template.aiContext || catInfo.description;

  const baseTexts: Record<string, string[]> = {
    political: [
      'Vote on November 5th. Your voice matters in shaping our community\'s future.',
      'A leader who listens. A champion for working families. Experience we can trust.',
      'Together, we can build a stronger, safer, and more prosperous community for everyone.',
      'Endorsed by teachers, firefighters, and community leaders who know John Doe gets results.',
      'Time for change. Time for progress. Time to vote for a leader who puts you first.',
    ],
    'mass-mailer': [
      'Limited time offer! Visit us this week and save big on everything in store.',
      'Your trusted local experts. Quality you can count on. Service you can rely on.',
      'Don\'t miss our biggest sale of the year. Door prizes, free samples, and incredible deals.',
      'New customers welcome! Experience the difference that quality service makes.',
      'Call today for a free consultation. Satisfaction guaranteed or your money back.',
    ],
    postcard: [
      'You\'re invited! Join us for a special event. We can\'t wait to celebrate with you.',
      'Thank you for your continued trust and support. We truly appreciate you.',
      'Mark your calendar! You won\'t want to miss this exciting event.',
      'We\'ve moved! Same great service, now at a new convenient location.',
      'Special offer just for you. Present this card to receive your exclusive discount.',
    ],
    'real-estate': [
      'Just listed! Don\'t miss this beautiful home in a prime neighborhood.',
      'Open house this weekend. Come see your future home and fall in love.',
      'Thinking of selling? The market is hot. Let me get you top dollar for your home.',
      'Free home valuation available. Your home may be worth more than you think.',
      'Your neighborhood expert. 15 years of results. Call today for a free consultation.',
    ],
  };

  const texts = baseTexts[template.category] || baseTexts['postcard'];
  texts.forEach((text, i) => {
    suggestions.push({
      id: `sug-${template.id}-${i}`,
      text,
      context: ctx,
      category: catInfo.label,
    });
  });

  return suggestions;
}

export function getQuickTextOptions(template: Template): string[] {
  const headlineOptions: Record<string, string[]> = {
    political: ['VOTE FOR CHANGE', 'YOUR VOICE MATTERS', 'STAND WITH US', 'FOR A BETTER TOMORROW', 'EXPERIENCE THAT DELIVERS'],
    'mass-mailer': ['GRAND OPENING!', 'BIG SAVINGS INSIDE', 'DON\'T MISS OUT', 'LIMITED TIME OFFER', 'QUALITY YOU TRUST'],
    postcard: ['YOU\'RE INVITED', 'THANK YOU', 'SAVE THE DATE', 'SPECIAL ANNOUNCEMENT', 'WE\'VE MOVED'],
    'real-estate': ['JUST LISTED!', 'OPEN HOUSE', 'JUST SOLD!', 'PRICE REDUCED', 'FREE HOME VALUATION'],
  };

  return headlineOptions[template.category] || headlineOptions['postcard'];
}

export { getAllTemplates, getCategories };
