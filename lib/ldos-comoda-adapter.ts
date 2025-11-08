// LDOS-CoMoDa Dataset Adapter for Neuro-Symbolic CARS

import { Context, Behavior } from './neurosymbolic-engine';

export interface LDOSCoMoDaEntry {
  userId: number;
  itemId: number;
  rating: number;
  time: string;
  daytype: string;
  season: string;
  location: string;
  weather: string;
  social: string;
  endEmo: string;
  dominantEmo: string;
  mood: string;
  physical: string;
  decision: string;
  interaction: number;
}

// Sample LDOS-CoMoDa-like data generator
export function generateSampleData(numUsers: number = 5, entriesPerUser: number = 20): LDOSCoMoDaEntry[] {
  const data: LDOSCoMoDaEntry[] = [];

  const times = ['morning', 'afternoon', 'evening', 'night'];
  const daytypes = ['working', 'weekend', 'holiday'];
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  const locations = ['home', 'public_place', 'friend_house'];
  const weathers = ['sunny', 'rainy', 'cloudy', 'stormy'];
  const socials = ['alone', 'partner', 'friends', 'family'];
  const emotions = ['sad', 'happy', 'scared', 'surprised', 'angry', 'disgusted', 'neutral'];
  const moods = ['positive', 'neutral', 'negative'];
  const physical = ['healthy', 'ill'];
  const decisions = ['user_decided', 'user_not_decided'];

  const movieGenres = ['action', 'comedy', 'drama', 'horror', 'scifi', 'romance', 'documentary', 'thriller'];

  for (let userId = 1; userId <= numUsers; userId++) {
    for (let i = 0; i < entriesPerUser; i++) {
      data.push({
        userId,
        itemId: Math.floor(Math.random() * 100) + 1,
        rating: Math.floor(Math.random() * 5) + 1,
        time: times[Math.floor(Math.random() * times.length)],
        daytype: daytypes[Math.floor(Math.random() * daytypes.length)],
        season: seasons[Math.floor(Math.random() * seasons.length)],
        location: locations[Math.floor(Math.random() * locations.length)],
        weather: weathers[Math.floor(Math.random() * weathers.length)],
        social: socials[Math.floor(Math.random() * socials.length)],
        endEmo: emotions[Math.floor(Math.random() * emotions.length)],
        dominantEmo: emotions[Math.floor(Math.random() * emotions.length)],
        mood: moods[Math.floor(Math.random() * moods.length)],
        physical: physical[Math.floor(Math.random() * physical.length)],
        decision: decisions[Math.floor(Math.random() * decisions.length)],
        interaction: Math.floor(Math.random() * 10) + 1
      });
    }
  }

  return data;
}

// Convert LDOS-CoMoDa entry to Context
export function entryToContext(entry: LDOSCoMoDaEntry): Context {
  return {
    id: `context_u${entry.userId}_${entry.time}_${entry.location}_${entry.social}`,
    type: `${entry.daytype}_${entry.time}`,
    features: {
      time: entry.time,
      daytype: entry.daytype,
      season: entry.season,
      location: entry.location,
      weather: entry.weather,
      social: entry.social,
      mood: entry.mood,
      physical: entry.physical,
      dominantEmo: entry.dominantEmo
    }
  };
}

// Convert LDOS-CoMoDa entry to Behavior
export function entryToBehavior(entry: LDOSCoMoDaEntry, repetitionCount: number = 1): Behavior {
  // Positive reinforcement based on rating (normalized to 0-1)
  const positiveReinforcement = entry.rating / 5.0;

  return {
    id: `behavior_${entry.userId}_${entry.itemId}`,
    action: `watch_item_${entry.itemId}`,
    repetition: repetitionCount,
    positiveReinforcement,
    timestamp: Date.now()
  };
}

// Process LDOS-CoMoDa dataset to extract habits
export function processLDOSCoMoDaDataset(entries: LDOSCoMoDaEntry[]): {
  contexts: Map<string, Context>;
  behaviors: Map<string, Behavior[]>;
  userHabits: Map<number, Array<{ context: Context; behaviors: Behavior[] }>>;
} {
  const contexts = new Map<string, Context>();
  const behaviors = new Map<string, Behavior[]>();
  const userHabits = new Map<number, Array<{ context: Context; behaviors: Behavior[] }>>();

  // Group entries by user and context
  const userContextMap = new Map<number, Map<string, LDOSCoMoDaEntry[]>>();

  entries.forEach(entry => {
    const context = entryToContext(entry);
    contexts.set(context.id, context);

    if (!userContextMap.has(entry.userId)) {
      userContextMap.set(entry.userId, new Map());
    }

    const userContexts = userContextMap.get(entry.userId)!;
    if (!userContexts.has(context.id)) {
      userContexts.set(context.id, []);
    }

    userContexts.get(context.id)!.push(entry);
  });

  // Extract behaviors with repetition counts
  userContextMap.forEach((contextMap, userId) => {
    const habits: Array<{ context: Context; behaviors: Behavior[] }> = [];

    contextMap.forEach((entries, contextId) => {
      const context = contexts.get(contextId)!;

      // Count item repetitions in this context
      const itemCounts = new Map<number, { count: number; totalRating: number }>();
      entries.forEach(entry => {
        const current = itemCounts.get(entry.itemId) || { count: 0, totalRating: 0 };
        itemCounts.set(entry.itemId, {
          count: current.count + 1,
          totalRating: current.totalRating + entry.rating
        });
      });

      // Convert to behaviors
      const contextBehaviors: Behavior[] = [];
      itemCounts.forEach((data, itemId) => {
        const avgRating = data.totalRating / data.count;
        contextBehaviors.push({
          id: `behavior_${userId}_${itemId}_${contextId}`,
          action: `watch_item_${itemId}`,
          repetition: data.count,
          positiveReinforcement: avgRating / 5.0,
          timestamp: Date.now()
        });
      });

      behaviors.set(contextId, contextBehaviors);
      habits.push({ context, behaviors: contextBehaviors });
    });

    userHabits.set(userId, habits);
  });

  return { contexts, behaviors, userHabits };
}

// Evaluate compositional generalization
export function evaluateComposition(
  trainContexts: string[],
  testContexts: string[],
  userHabits: Map<number, Array<{ context: Context; behaviors: Behavior[] }>>
): {
  trainSize: number;
  testSize: number;
  uniqueContextTypes: number;
  avgBehaviorsPerContext: number;
} {
  const allContextTypes = new Set<string>();
  let totalBehaviors = 0;
  let totalContexts = 0;

  userHabits.forEach(habits => {
    habits.forEach(({ context, behaviors }) => {
      allContextTypes.add(context.type);
      totalBehaviors += behaviors.length;
      totalContexts += 1;
    });
  });

  return {
    trainSize: trainContexts.length,
    testSize: testContexts.length,
    uniqueContextTypes: allContextTypes.size,
    avgBehaviorsPerContext: totalBehaviors / (totalContexts || 1)
  };
}
