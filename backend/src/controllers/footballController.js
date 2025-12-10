const FootballLiveMatch = require('../models/FootballLiveMatch');
const FootballUpcomingMatch = require('../models/FootballUpcomingMatch');
const FootballLeague = require('../models/FootballLeague');
const FootballTeam = require('../models/FootballTeam');
const FootballStanding = require('../models/FootballStanding');
const { getFootballMatchDetails } = require('../services/apiFootball');

// Get live football matches
const getLive = async (req, res) => {
  try {
    const matches = await FootballLiveMatch.find()
      .sort({ 'fixture.date': -1 })
      .limit(100);

    res.json({
      success: true,
      data: { matches },
      count: matches.length,
    });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Error fetching live football matches:', error);
    }
    res.status(500).json({
      success: false,
      message: 'Failed to fetch live football matches',
      error: error.message,
    });
  }
};

// Get upcoming football matches
const getUpcoming = async (req, res) => {
  try {
    const { date, leagueId } = req.query;
    const query = {};

    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      query['fixture.date'] = { $gte: startDate, $lte: endDate };
    } else {
      // Default to today and future
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      query['fixture.date'] = { $gte: today };
    }

    if (leagueId) {
      query['league.id'] = parseInt(leagueId);
    }

    const matches = await FootballUpcomingMatch.find(query)
      .sort({ 'fixture.date': 1 })
      .limit(200);

    res.json({
      success: true,
      data: { matches },
      count: matches.length,
    });
  } catch (error) {
    console.error('Error fetching upcoming football matches:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch upcoming football matches',
      error: error.message,
    });
  }
};

// Get football leagues
const getLeagues = async (req, res) => {
  try {
    const { country } = req.query;
    const query = {};

    if (country) {
      query['country.name'] = new RegExp(country, 'i');
    }

    const leagues = await FootballLeague.find(query)
      .sort({ 'league.name': 1 });

    res.json({
      success: true,
      data: { leagues },
      count: leagues.length,
    });
  } catch (error) {
    console.error('Error fetching football leagues:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch football leagues',
      error: error.message,
    });
  }
};

// Get football teams
const getTeams = async (req, res) => {
  try {
    const { leagueId, search } = req.query;
    const query = {};

    if (leagueId) {
      // Note: This would require a different approach if teams are stored per league
      // For now, we'll return all teams or filter by name
    }

    if (search) {
      query['team.name'] = new RegExp(search, 'i');
    }

    const teams = await FootballTeam.find(query)
      .sort({ 'team.name': 1 })
      .limit(500);

    res.json({
      success: true,
      data: { teams },
      count: teams.length,
    });
  } catch (error) {
    console.error('Error fetching football teams:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch football teams',
      error: error.message,
    });
  }
};

// Get football standings
const getStandings = async (req, res) => {
  try {
    const { leagueId, season } = req.query;

    if (!leagueId) {
      return res.status(400).json({
        success: false,
        message: 'League ID is required',
      });
    }

    const query = {
      league_id: parseInt(leagueId),
    };

    if (season) {
      query.season = parseInt(season);
    } else {
      // Default to current season
      const currentYear = new Date().getFullYear();
      query.season = currentYear;
    }

    const standings = await FootballStanding.find(query);

    if (standings.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Standings not found for this league and season',
      });
    }

    res.json({
      success: true,
      data: standings[0],
    });
  } catch (error) {
    console.error('Error fetching football standings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch football standings',
      error: error.message,
    });
  }
};

// Get football match details
const getMatch = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Match ID is required',
      });
    }

    // First try to get from database
    let match = await FootballLiveMatch.findOne({ match_id: parseInt(id) });
    
    if (!match) {
      match = await FootballUpcomingMatch.findOne({ match_id: parseInt(id) });
    }

    // If not in DB, fetch from API and return (but don't save to avoid rate limits)
    if (!match) {
      const apiResult = await getFootballMatchDetails(parseInt(id));
      if (apiResult.success && apiResult.data) {
        return res.json({
          success: true,
          data: apiResult.data,
          source: 'api',
        });
      } else {
        return res.status(404).json({
          success: false,
          message: 'Match not found',
        });
      }
    }

    // If match is live, try to get latest details from API
    if (match.fixture?.status?.short === 'LIVE' || match.fixture?.status?.short === 'HT') {
      try {
        const apiResult = await getFootballMatchDetails(parseInt(id));
        if (apiResult.success && apiResult.data) {
          return res.json({
            success: true,
            data: apiResult.data,
            source: 'api',
          });
        }
      } catch (error) {
        // If API fails, return cached data
        console.error('Error fetching live match details from API:', error.message);
      }
    }

    res.json({
      success: true,
      data: {
        fixture: match,
        events: match.events || [],
        statistics: match.statistics || [],
        lineups: match.lineups || [],
      },
      source: 'database',
    });
  } catch (error) {
    console.error('Error fetching football match details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch football match details',
      error: error.message,
    });
  }
};

module.exports = {
  getLive,
  getUpcoming,
  getLeagues,
  getTeams,
  getStandings,
  getMatch,
};


