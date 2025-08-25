/**
 * Card values mapping
 */
const cardValues = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
  'J': 11, 'Q': 12, 'K': 13, 'A': 14
};

let botSelectedCardIndex = -1;
let botSelectedRow = -1;
let botSelectedCol = -1;

/**
 * Hand rankings
 */
const handRanks = {
  HIGH_CARD: 0,
  ONE_PAIR: 2,
  TWO_PAIR: 5,
  THREE_OF_A_KIND: 10,
  STRAIGHT: 15,
  FLUSH: 20,
  FULL_HOUSE: 25,
  FOUR_OF_A_KIND: 50,
  STRAIGHT_FLUSH: 100
};

/**
 * Parse a hand string into structured data
 */
function parseHand(handString) {

  //console.log ("typeof handstring= "+ typeof handString);
  //console.log (handString);
  
  const cards = handString.split(' ');
  //console.log("inside parseHand, for cards= " +cards);
  
  return cards.map(card => {
    // Handle 10 as a special case
    if (card.startsWith('10')) {
      return {
        value: 10,
        suit: card.slice(2)
      };
    }
    
    return {
      value: cardValues[card[0]],
      suit: card[1]
    };
  });
}

/**
 * Check for flush (all same suit)
 */
function isFlush(hand) {
  const firstSuit = hand[0].suit;
  return hand.every(card => card.suit === firstSuit);
}

/**
 * Check for straight (sequential values)
 */
function isStraight(hand) {
  const sortedValues = hand.map(card => card.value).sort((a, b) => a - b);
  
  // Check for A-5 straight (special case)
  if (JSON.stringify(sortedValues) === JSON.stringify([2, 3, 4, 5, 14])) {
    return 5; // Return highest card (5 in this case)
  }
  
  // Check for regular straight
  for (let i = 1; i < sortedValues.length; i++) {
    if (sortedValues[i] !== sortedValues[i-1] + 1) {
      return 0;
    }
  }
  
  return sortedValues[sortedValues.length - 1]; // Return highest card
}

/**
 * Count occurrences of each card value
 */
function getValueCounts(hand) {
  const counts = {};
  hand.forEach(card => {
    counts[card.value] = (counts[card.value] || 0) + 1;
  });
  return counts;
}

/**
 * Evaluate the hand and determine its rank
 */
function evaluateHand(hand) {
  //console.log ("inside evaluateHand, calling parseHand for hand=" + hand);
  const parsedHand = parseHand(hand);
  const valueCounts = getValueCounts(parsedHand);
  const values = Object.keys(valueCounts).map(Number).sort((a, b) => b - a);
  const flush = isFlush(parsedHand);
  const straightHighCard = isStraight(parsedHand);
  
  // Check for straight flush
  if (flush && straightHighCard) {
    return {
      rank: handRanks.STRAIGHT_FLUSH,
      highCard: straightHighCard,
      values: values
    };
  }
  
  // Check for four of a kind
  for (const value in valueCounts) {
    if (valueCounts[value] === 4) {
      const kicker = values.find(v => v !== Number(value));
      return {
        rank: handRanks.FOUR_OF_A_KIND,
        quadValue: Number(value),
        kicker: kicker,
        values: values
      };
    }
  }
  
  // Check for full house
  const hasThreeOfAKind = Object.values(valueCounts).includes(3);
  const hasPair = Object.values(valueCounts).includes(2);
  if (hasThreeOfAKind && hasPair) {
    const threeValue = Number(Object.keys(valueCounts).find(val => valueCounts[val] === 3));
    const pairValue = Number(Object.keys(valueCounts).find(val => valueCounts[val] === 2));
    return {
      rank: handRanks.FULL_HOUSE,
      threeValue: threeValue,
      pairValue: pairValue,
      values: values
    };
  }
  
  // Check for flush
  if (flush) {
    return {
      rank: handRanks.FLUSH,
      values: values
    };
  }
  
  // Check for straight
  if (straightHighCard) {
    return {
      rank: handRanks.STRAIGHT,
      highCard: straightHighCard,
      values: values
    };
  }
  
  // Check for three of a kind
  if (hasThreeOfAKind) {
    const threeValue = Number(Object.keys(valueCounts).find(val => valueCounts[val] === 3));
    const kickers = values.filter(v => v !== threeValue);
    return {
      rank: handRanks.THREE_OF_A_KIND,
      threeValue: threeValue,
      kickers: kickers,
      values: values
    };
  }
  
  // Count the number of pairs
  const pairs = Object.entries(valueCounts).filter(([_, count]) => count === 2);
  
  // Check for two pair
  if (pairs.length === 2) {
    const pairValues = pairs.map(([value, _]) => Number(value)).sort((a, b) => b - a);
    const kicker = values.find(v => !pairValues.includes(v));
    return {
      rank: handRanks.TWO_PAIR,
      highPair: pairValues[0],
      lowPair: pairValues[1],
      kicker: kicker,
      values: values
    };
  }
  
  // Check for one pair
  if (pairs.length === 1) {
    const pairValue = Number(pairs[0][0]);
    const kickers = values.filter(v => v !== pairValue);
    return {
      rank: handRanks.ONE_PAIR,
      pairValue: pairValue,
      kickers: kickers,
      values: values
    };
  }
  
  // If nothing else, it's a high card hand
  return {
    rank: handRanks.HIGH_CARD,
    values: values
  };
}

/**
 * Compare two poker hands and determine the winner
 * @param {string} hand1 - First poker hand in format like "Ac 3d 4s 5c Jh"
 * @param {string} hand2 - Second poker hand in format like "Jc 10d Qh Ks As"
 * @returns {Object} Result containing winning hand and rank (0-8)
 */
function comparePokerHands(hand1, hand2) {
  const hand1Eval = evaluateHand(hand1);
  const hand2Eval = evaluateHand(hand2);
  
  // First compare ranks
  if (hand1Eval.rank !== hand2Eval.rank) {
    if (hand1Eval.rank > hand2Eval.rank) {
      return { winner: hand1, rank: hand1Eval.rank };
    } else {
      return { winner: hand2, rank: hand2Eval.rank };
    }
  }
  
  // If ranks are equal, compare within the rank
  const comparison = compareEqualRanks(hand1Eval, hand2Eval);
  
  if (comparison > 0) {
    return { winner: hand1, rank: hand1Eval.rank };
  } else if (comparison < 0) {
    return { winner: hand2, rank: hand2Eval.rank };
  } else {
    return { winner: "Tie", rank: hand1Eval.rank };
  }
}

/**
 * Compare hands of equal rank
 */
function compareEqualRanks(eval1, eval2) {
  if (eval1.rank === handRanks.STRAIGHT_FLUSH || 
      eval1.rank === handRanks.STRAIGHT) {
    return eval1.highCard - eval2.highCard;
  }
  
  if (eval1.rank === handRanks.FOUR_OF_A_KIND) {
    if (eval1.quadValue !== eval2.quadValue) {
      return eval1.quadValue - eval2.quadValue;
    }
    return eval1.kicker - eval2.kicker;
  }
  
  if (eval1.rank === handRanks.FULL_HOUSE) {
    if (eval1.threeValue !== eval2.threeValue) {
      return eval1.threeValue - eval2.threeValue;
    }
    return eval1.pairValue - eval2.pairValue;
  }
  
  if (eval1.rank === handRanks.FLUSH || 
      eval1.rank === handRanks.HIGH_CARD) {
    for (let i = 0; i < eval1.values.length; i++) {
      if (eval1.values[i] !== eval2.values[i]) {
        return eval1.values[i] - eval2.values[i];
      }
    }
    return 0; // Identical hands
  }
  
  if (eval1.rank === handRanks.THREE_OF_A_KIND) {
    if (eval1.threeValue !== eval2.threeValue) {
      return eval1.threeValue - eval2.threeValue;
    }
    for (let i = 0; i < eval1.kickers.length; i++) {
      if (eval1.kickers[i] !== eval2.kickers[i]) {
        return eval1.kickers[i] - eval2.kickers[i];
      }
    }
    return 0;
  }
  
  if (eval1.rank === handRanks.TWO_PAIR) {
    if (eval1.highPair !== eval2.highPair) {
      return eval1.highPair - eval2.highPair;
    }
    if (eval1.lowPair !== eval2.lowPair) {
      return eval1.lowPair - eval2.lowPair;
    }
    return eval1.kicker - eval2.kicker;
  }
  
  if (eval1.rank === handRanks.ONE_PAIR) {
    if (eval1.pairValue !== eval2.pairValue) {
      return eval1.pairValue - eval2.pairValue;
    }
    for (let i = 0; i < eval1.kickers.length; i++) {
      if (eval1.kickers[i] !== eval2.kickers[i]) {
        return eval1.kickers[i] - eval2.kickers[i];
      }
    }
    return 0;
  }
  
  return 0; // Default case (should never happen)
}

/**
 * Get the rank of a poker hand
 * @param {string} hand - Poker hand in format like "Ac 3d 4s 5c Jh"
 * @returns {number} The rank of the hand (0-8)
 */
function getHandRank(hand) {
  //console.log ("inside getHandRank");
  const handEval = evaluateHand(hand);
  return handEval.rank;  // Return the rank of the hand
}

// Example usage:
// const result = comparePokerHands("Ac Ad As 5c Jh", "Jc 10d Qh Ks As");
// console.log(`Winner: ${result.winner}`);
// console.log(`Hand rank: ${result.rank}`);






