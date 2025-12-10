import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { FileText, Calendar, Filter } from 'lucide-react';
import { BannerAd, SidebarAd } from './GoogleAds';

export function MatchBulletin({ showAds = true }) {
  const [matches, setMatches] = useState([]);
  const [sports, setSports] = useState(['all']);
  const [selectedSport, setSelectedSport] = useState('all');
  const [loading, setLoading] = useState(true);

  // Initialize from URL params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const type = params.get('type');
    if (type === 'football' || type === 'basketball') {
      setSelectedSport(type);
    }
  }, []);

  // API function for fetching matches
  async function fetchMatches(sportType = 'all') {
    setLoading(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const today = new Date().toISOString().split('T')[0];
      const allMatches = [];
      
      // Fetch football matches
      if (sportType === 'all' || sportType === 'football') {
        try {
          const footballRes = await fetch(`${API_URL}/api/football/upcoming?date=${today}`);
          const footballData = await footballRes.json();
          if (footballData.success && footballData.data?.matches) {
            const footballMatches = footballData.data.matches.map(match => ({
              id: match.match_id,
              homeTeam: match.teams?.home?.name || 'TBD',
              awayTeam: match.teams?.away?.name || 'TBD',
              league: match.league?.name || 'Unknown League',
              date: match.fixture?.date ? new Date(match.fixture.date).toLocaleDateString() : 'TBD',
              time: match.fixture?.date ? new Date(match.fixture.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD',
              sport: 'football',
            }));
            allMatches.push(...footballMatches);
          }
        } catch (error) {
          // Silent fail
        }
      }
      
      // Fetch basketball matches
      if (sportType === 'all' || sportType === 'basketball') {
        try {
          const basketballRes = await fetch(`${API_URL}/api/basketball/upcoming?date=${today}`);
          const basketballData = await basketballRes.json();
          if (basketballData.success && basketballData.data?.matches) {
            const basketballMatches = basketballData.data.matches.map(match => ({
              id: match.match_id,
              homeTeam: match.teams?.home?.name || 'TBD',
              awayTeam: match.teams?.away?.name || 'TBD',
              league: match.league?.name || 'Unknown League',
              date: match.fixture?.date ? new Date(match.fixture.date).toLocaleDateString() : 'TBD',
              time: match.fixture?.date ? new Date(match.fixture.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD',
              sport: 'basketball',
            }));
            allMatches.push(...basketballMatches);
          }
        } catch (error) {
          // Silent fail
        }
      }
      
      setMatches(allMatches);
    } catch (error) {
      setMatches([]);
    } finally {
      setLoading(false);
    }
  }

  // API function for fetching sports
  async function fetchSports() {
    try {
      // Set available sports
      setSports(['all', 'football', 'basketball']);
    } catch (error) {
      setSports(['all']);
    }
  }

  useEffect(() => {
    fetchMatches(selectedSport);
    fetchSports();
    // Update URL when sport changes
    const url = selectedSport === 'all' ? '/bulletin' : `/bulletin?type=${selectedSport}`;
    window.history.pushState({}, '', url);
  }, [selectedSport]);

  const filteredMatches = selectedSport === 'all' 
    ? matches 
    : matches.filter(m => m.sport === selectedSport);

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div className="flex items-center space-x-3">
            <FileText className="w-8 h-8 text-amber-500" />
            <div>
              <h1 className="text-4xl">Match Bulletin</h1>
              <p className="text-gray-400">Today's matches</p>
            </div>
          </div>
        </motion.div>

        {/* Sport Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center space-x-3 mb-8"
        >
          <Filter className="w-5 h-5 text-gray-400" />
          <div className="flex flex-wrap gap-2">
            {sports.map((sport) => (
              <motion.button
                key={sport}
                onClick={() => setSelectedSport(sport)}
                className={`px-4 py-2 rounded-lg transition-all ${
                  selectedSport === sport
                    ? 'bg-green-600 text-white shadow-lg shadow-green-500/50'
                    : 'bg-gray-900 text-gray-400 hover:bg-gray-800 hover:text-white border border-gray-800'
                }`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {sport === 'all' ? 'All Sports' : sport}
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Matches List */}
        {loading ? (
          <div className="text-center py-12">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full mx-auto mb-4"
            />
            <p className="text-gray-400">Loading matches...</p>
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg mb-2">No scheduled matches today</p>
            <p className="text-gray-500 text-sm">No scheduled matches today (free API plan limit).</p>
          </div>
        ) : (
          <div className="space-y-4 mb-8">
            {filteredMatches.map((match, index) => (
            <motion.div
              key={match.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-gradient-to-br from-gray-900 to-gray-900 border border-amber-500/20 rounded-xl p-6 transition-all hover:border-amber-500/40"
              whileHover={{ x: 4 }}
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                {/* Match Info */}
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <span className="px-3 py-1 bg-green-500/20 text-green-500 text-xs rounded-lg">
                      {match.league}
                    </span>
                    <div className="flex items-center space-x-2 text-sm text-gray-400">
                      <Calendar className="w-4 h-4" />
                      <span>{match.date}</span>
                      <span>•</span>
                      <span>{match.time}</span>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center space-x-3">
                      <span className="text-lg text-white">{match.homeTeam}</span>
                    </div>
                    <div className="text-gray-500 text-sm">vs</div>
                    <div className="flex items-center space-x-3">
                      <span className="text-lg text-white">{match.awayTeam}</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

                }`}

                whileHover={{ scale: 1.05 }}

                whileTap={{ scale: 0.95 }}

              >

                {sport === 'all' ? 'All Sports' : sport}

              </motion.button>

            ))}

          </div>

        </motion.div>



        {/* Matches List */}

        {loading ? (

          <div className="text-center py-12">

            <motion.div

              animate={{ rotate: 360 }}

              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}

              className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full mx-auto mb-4"

            />

            <p className="text-gray-400">Loading matches...</p>

          </div>

        ) : filteredMatches.length === 0 ? (

          <div className="text-center py-12">

            <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4" />

            <p className="text-gray-400 text-lg mb-2">No matches scheduled</p>

            <p className="text-gray-500 text-sm">Matches will appear here once scheduled</p>

          </div>

        ) : (

          <div className="space-y-4 mb-8">

            {filteredMatches.map((match, index) => (

            <motion.div

              key={match.id}

              initial={{ opacity: 0, x: -20 }}

              animate={{ opacity: 1, x: 0 }}

              transition={{ delay: index * 0.05 }}

              className="bg-gradient-to-br from-gray-900 to-gray-900 border border-amber-500/20 rounded-xl p-6 transition-all hover:border-amber-500/40"

              whileHover={{ x: 4 }}

            >

              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">

                {/* Match Info */}

                <div className="flex-1">

                  <div className="flex items-center space-x-3 mb-3">

                    <span className="px-3 py-1 bg-green-500/20 text-green-500 text-xs rounded-lg">

                      {match.league}

                    </span>

                    <div className="flex items-center space-x-2 text-sm text-gray-400">

                      <Calendar className="w-4 h-4" />

                      <span>{match.date}</span>

                      <span>•</span>

                      <span>{match.time}</span>

                    </div>

                  </div>

                  

                  <div className="space-y-2">

                    <div className="flex items-center space-x-3">

                      <span className="text-lg text-white">{match.homeTeam}</span>

                    </div>

                    <div className="text-gray-500 text-sm">vs</div>

                    <div className="flex items-center space-x-3">

                      <span className="text-lg text-white">{match.awayTeam}</span>

                    </div>

                  </div>

                </div>

              </div>

            </motion.div>

            ))}

          </div>

        )}

      </div>

    </div>

  );

}





                whileHover={{ scale: 1.05 }}

                whileTap={{ scale: 0.95 }}

              >

                {sport === 'all' ? 'All Sports' : sport}

              </motion.button>

            ))}

          </div>

        </motion.div>



        {/* Matches List */}

        {loading ? (

          <div className="text-center py-12">

            <motion.div

              animate={{ rotate: 360 }}

              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}

              className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full mx-auto mb-4"

            />

            <p className="text-gray-400">Loading matches...</p>

          </div>

        ) : filteredMatches.length === 0 ? (

          <div className="text-center py-12">

            <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4" />

            <p className="text-gray-400 text-lg mb-2">No matches scheduled</p>

            <p className="text-gray-500 text-sm">Matches will appear here once scheduled</p>

          </div>

        ) : (

          <div className="space-y-4 mb-8">

            {filteredMatches.map((match, index) => (

            <motion.div

              key={match.id}

              initial={{ opacity: 0, x: -20 }}

              animate={{ opacity: 1, x: 0 }}

              transition={{ delay: index * 0.05 }}

              className="bg-gradient-to-br from-gray-900 to-gray-900 border border-amber-500/20 rounded-xl p-6 transition-all hover:border-amber-500/40"

              whileHover={{ x: 4 }}

            >

              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">

                {/* Match Info */}

                <div className="flex-1">

                  <div className="flex items-center space-x-3 mb-3">

                    <span className="px-3 py-1 bg-green-500/20 text-green-500 text-xs rounded-lg">

                      {match.league}

                    </span>

                    <div className="flex items-center space-x-2 text-sm text-gray-400">

                      <Calendar className="w-4 h-4" />

                      <span>{match.date}</span>

                      <span>•</span>

                      <span>{match.time}</span>

                    </div>

                  </div>

                  

                  <div className="space-y-2">

                    <div className="flex items-center space-x-3">

                      <span className="text-lg text-white">{match.homeTeam}</span>

                    </div>

                    <div className="text-gray-500 text-sm">vs</div>

                    <div className="flex items-center space-x-3">

                      <span className="text-lg text-white">{match.awayTeam}</span>

                    </div>

                  </div>

                </div>

              </div>

            </motion.div>

            ))}

          </div>

        )}

      </div>

    </div>

  );

}




