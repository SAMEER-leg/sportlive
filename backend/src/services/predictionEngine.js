const FootballUpcomingMatch = require('../models/FootballUpcomingMatch');
const BasketballUpcomingMatch = require('../models/BasketballUpcomingMatch');
const FootballStanding = require('../models/FootballStanding');
const BasketballStanding = require('../models/BasketballStanding');
const PredictionCache = require('../models/PredictionCache');

// Get team rank from standings
const getTeamRank = async (teamId, leagueId, sport = 'football') => {
  try {
    const currentYear = new Date().getFullYear();
    let standing;
    
    if (sport === 'football') {
      standing = await FootballStanding.findOne({ league_id: leagueId, season: currentYear });
    } else {
      standing = await BasketballStanding.findOne({ league_id: leagueId, season: currentYear });
    }
    
    if (!standing || !standing.league?.standings) return null;
    
    const teamStanding = standing.league.standings.find(
      s => s.team?.id === teamId || s.team?.id === parseInt(teamId)
    );
    
    return teamStanding ? (teamStanding.rank || teamStanding.position || null) : null;
  } catch (error) {
    return null;
  }
};

// Calculate confidence based on factors
const calculateConfidence = (factors) => {
  let baseConfidence = 50;
  
  // Home advantage
  if (factors.homeAdvantage) baseConfidence += 10;
  
  // Rank difference
  if (factors.rankDiff > 0) {
    baseConfidence += Math.min(factors.rankDiff * 3, 20);
  } else if (factors.rankDiff < 0) {
    baseConfidence -= Math.min(Math.abs(factors.rankDiff) * 3, 20);
  }
  
  // Form factor
  if (factors.formFactor > 0) baseConfidence += factors.formFactor * 5;
  
  // Clamp between 55-90 for banker, 55-70 for surprise
  return Math.max(55, Math.min(90, baseConfidence));
};

// Generate Banker prediction
const generateBanker = async (match, sport = 'football') => {
  try {
    const homeTeamId = match.teams?.home?.id;
    const awayTeamId = match.teams?.away?.id;
    const leagueId = match.league?.id;
    
    if (!homeTeamId || !awayTeamId || !leagueId) return null;
    
    // Get team ranks
    const homeRank = await getTeamRank(homeTeamId, leagueId, sport);
    const awayRank = await getTeamRank(awayTeamId, leagueId, sport);
    
    if (!homeRank || !awayRank) return null;
    
    // Banker conditions: Home team rank < Away rank (better rank = lower number)
    if (homeRank >= awayRank) return null;
    
    // Calculate confidence
    const rankDiff = awayRank - homeRank;
    const factors = {
      homeAdvantage: true,
      rankDiff: rankDiff,
      formFactor: rankDiff > 3 ? 2 : 1,
    };
    
    const confidence = calculateConfidence(factors);
    
    // Banker: Home Win with 75-90% confidence
    if (confidence >= 75) {
      return {
        match_id: match.match_id || match.fixture?.id,
        sport,
        category: 'banker',
        prediction: 'Home Win',
        confidence: Math.min(90, confidence),
        homeTeam: {
          id: homeTeamId,
          name: match.teams.home.name,
          rank: homeRank,
        },
        awayTeam: {
          id: awayTeamId,
          name: match.teams.away.name,
          rank: awayRank,
        },
        league: {
          id: leagueId,
          name: match.league.name,
        },
        fixture: {
          date: match.fixture?.date,
          time: match.fixture?.date ? new Date(match.fixture.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD',
        },
        reasoning: {
          homeForm: `Rank ${homeRank}`,
          awayForm: `Rank ${awayRank}`,
          h2h: `Home team has better rank`,
          stats: { rankDifference: rankDiff },
        },
      };
    }
    
    return null;
  } catch (error) {
    return null;
  }
};

// Generate Surprise prediction
const generateSurprise = async (match, sport = 'football') => {
  try {
    const homeTeamId = match.teams?.home?.id;
    const awayTeamId = match.teams?.away?.id;
    const leagueId = match.league?.id;
    
    if (!homeTeamId || !awayTeamId || !leagueId) return null;
    
    // Get team ranks
    const homeRank = await getTeamRank(homeTeamId, leagueId, sport);
    const awayRank = await getTeamRank(awayTeamId, leagueId, sport);
    
    if (!homeRank || !awayRank) return null;
    
    // Surprise conditions: Away team rank better than home team
    if (awayRank >= homeRank) return null;
    
    // Calculate confidence (lower for surprise)
    const rankDiff = homeRank - awayRank;
    const factors = {
      homeAdvantage: false,
      rankDiff: -rankDiff, // Negative because away is better
      formFactor: rankDiff > 2 ? 1 : 0.5,
    };
    
    const confidence = calculateConfidence(factors);
    
    // Surprise: Away Win with 55-70% confidence
    if (confidence >= 55 && confidence <= 70) {
      return {
        match_id: match.match_id || match.fixture?.id,
        sport,
        category: 'surprise',
        prediction: 'Away Win',
        confidence: Math.max(55, Math.min(70, confidence)),
        homeTeam: {
          id: homeTeamId,
          name: match.teams.home.name,
          rank: homeRank,
        },
        awayTeam: {
          id: awayTeamId,
          name: match.teams.away.name,
          rank: awayRank,
        },
        league: {
          id: leagueId,
          name: match.league.name,
        },
        fixture: {
          date: match.fixture?.date,
          time: match.fixture?.date ? new Date(match.fixture.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD',
        },
        reasoning: {
          homeForm: `Rank ${homeRank}`,
          awayForm: `Rank ${awayRank}`,
          h2h: `Away team has better rank (underdog win)`,
          stats: { rankDifference: rankDiff },
        },
      };
    }
    
    return null;
  } catch (error) {
    return null;
  }
};

// Generate all predictions for a sport
const generatePredictions = async (sport = 'football') => {
  try {
    let matches = [];
    
    if (sport === 'football') {
      matches = await FootballUpcomingMatch.find({
        'fixture.date': { $gte: new Date() },
      }).limit(50);
    } else {
      matches = await BasketballUpcomingMatch.find({
        'fixture.date': { $gte: new Date() },
      }).limit(50);
    }
    
    const predictions = [];
    
    for (const match of matches) {
      // Generate Banker
      const banker = await generateBanker(match, sport);
      if (banker) {
        predictions.push(banker);
      }
      
      // Generate Surprise
      const surprise = await generateSurprise(match, sport);
      if (surprise) {
        predictions.push(surprise);
      }
    }
    
    // Save to cache
    for (const pred of predictions) {
      await PredictionCache.findOneAndUpdate(
        { match_id: pred.match_id, category: pred.category, sport },
        pred,
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }
    
    // Update cache timestamp
    await PredictionCache.findOneAndUpdate(
      { sport, category: 'banker' },
      { lastUpdated: new Date() },
      { upsert: true }
    );
    
    return predictions;
  } catch (error) {
    return [];
  }
};

// Get VIP predictions (top 3 highest confidence)
const getVIPPredictions = async (sport = 'football') => {
  try {
    const predictions = await PredictionCache.find({
      sport,
      category: { $in: ['banker', 'surprise'] },
    })
      .sort({ confidence: -1 })
      .limit(3);
    
    // Mark as VIP
    const vipPredictions = predictions.map(p => ({
      ...p.toObject(),
      category: 'vip',
    }));
    
    return vipPredictions;
  } catch (error) {
    return [];
  }
};

module.exports = {
  generateBanker,
  generateSurprise,
  generatePredictions,
  getVIPPredictions,
};


