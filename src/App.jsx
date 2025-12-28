import React, { useState, useRef, useEffect } from 'react';
import { BookOpen, Sparkles, Image, Loader, Volume2, VolumeX, Play, Pause, RefreshCw, Wand2, Database, Save, Trash2, X } from 'lucide-react';

export default function StoryWriter() {
  const [title, setTitle] = useState('');
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [generatedImage, setGeneratedImage] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [currentScene, setCurrentScene] = useState(0);
  const [videoProgress, setVideoProgress] = useState(0);
  const [sceneImages, setSceneImages] = useState([]);
  const [savedStories, setSavedStories] = useState([]);
  const [dbLoading, setDbLoading] = useState(true);
  const [saveMessage, setSaveMessage] = useState('');
  const [showSavedStories, setShowSavedStories] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const videoIntervalRef = useRef(null);

  // Check if storage API is available
  const isStorageAvailable = () => {
    try {
      return typeof window !== 'undefined' && 
             typeof window.storage !== 'undefined' && 
             typeof window.storage.get === 'function' &&
             typeof window.storage.set === 'function';
    } catch (error) {
      console.log('Storage API not available:', error);
      return false;
    }
  };

  // Load saved stories from database on mount
  useEffect(() => {
    loadSavedStories();
  }, []);

  const loadSavedStories = async () => {
    setDbLoading(true);
    
    if (!isStorageAvailable()) {
      console.log('Using localStorage fallback (for localhost development)');
      try {
        const localStories = JSON.parse(localStorage.getItem('localStories') || '[]');
        setSavedStories(localStories.sort((a, b) => b.timestamp - a.timestamp));
      } catch (error) {
        console.error('Error loading from localStorage:', error);
        setSavedStories([]);
      }
      setDbLoading(false);
      return;
    }

    try {
      console.log('Loading stories from persistent storage...');
      const result = await window.storage.list('story:', false);
      console.log('List result:', result);
      
      if (result && result.keys && result.keys.length > 0) {
        const stories = [];
        for (const key of result.keys) {
          try {
            const data = await window.storage.get(key, false);
            if (data && data.value) {
              const parsedStory = JSON.parse(data.value);
              stories.push(parsedStory);
              console.log('Loaded story:', parsedStory.title);
            }
          } catch (err) {
            console.log('Error loading story:', key, err);
          }
        }
        setSavedStories(stories.sort((a, b) => b.timestamp - a.timestamp));
        console.log('Total stories loaded:', stories.length);
      } else {
        console.log('No stories found in storage');
        setSavedStories([]);
      }
    } catch (error) {
      console.error('Error loading saved stories:', error);
      setSavedStories([]);
    }
    setDbLoading(false);
  };

  const saveStoryToDatabase = async () => {
    if (!story) return;
    
    const storyData = {
      title: story.title,
      content: story.content,
      moral: story.moral,
      emoji: story.emoji,
      image: generatedImage,
      timestamp: Date.now()
    };

    if (!isStorageAvailable()) {
      console.log('Using localStorage fallback for saving');
      try {
        const localStories = JSON.parse(localStorage.getItem('localStories') || '[]');
        const existingIndex = localStories.findIndex(s => s.title.toLowerCase() === story.title.toLowerCase());
        
        if (existingIndex >= 0) {
          localStories[existingIndex] = storyData;
        } else {
          localStories.push(storyData);
        }
        
        localStorage.setItem('localStories', JSON.stringify(localStories));
        setSaveMessage('✅ Story saved permanently (localStorage)');
        setTimeout(() => setSaveMessage(''), 3000);
        await loadSavedStories();
        return;
      } catch (error) {
        console.error('Failed to save locally:', error);
        setSaveMessage('❌ Failed to save story locally');
        setTimeout(() => setSaveMessage(''), 3000);
        return;
      }
    }
    
    try {
      const key = `story:${story.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}`;
      console.log('Saving story with key:', key);
      
      const result = await window.storage.set(key, JSON.stringify(storyData), false);
      console.log('Save result:', result);
      
      if (result) {
        setSaveMessage('✅ Story saved permanently! Will persist across sessions.');
        setTimeout(() => setSaveMessage(''), 4000);
        await loadSavedStories();
      } else {
        throw new Error('Storage set returned null');
      }
    } catch (error) {
      console.error('Failed to save story:', error);
      setSaveMessage('❌ Failed to save story: ' + error.message);
      setTimeout(() => setSaveMessage(''), 4000);
    }
  };

  const loadStoryFromDatabase = async (storyTitle) => {
    if (!isStorageAvailable()) {
      console.log('Loading from localStorage');
      try {
        const localStories = JSON.parse(localStorage.getItem('localStories') || '[]');
        const storyData = localStories.find(s => s.title.toLowerCase() === storyTitle.toLowerCase());
        
        if (storyData) {
          setStory({
            title: storyData.title,
            content: storyData.content,
            moral: storyData.moral,
            emoji: storyData.emoji
          });
          setGeneratedImage(storyData.image);
          setTitle(storyData.title);
          generateMultipleImages(storyData);
          setShowVideoPlayer(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return true;
        }
      } catch (error) {
        console.error('Story not found locally:', error);
      }
      return false;
    }

    try {
      const key = `story:${storyTitle.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}`;
      console.log('Loading story with key:', key);
      
      const result = await window.storage.get(key, false);
      console.log('Load result:', result);
      
      if (result && result.value) {
        const storyData = JSON.parse(result.value);
        setStory({
          title: storyData.title,
          content: storyData.content,
          moral: storyData.moral,
          emoji: storyData.emoji
        });
        setGeneratedImage(storyData.image);
        setTitle(storyData.title);
        generateMultipleImages(storyData);
        setShowVideoPlayer(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        console.log('Story loaded successfully:', storyData.title);
        return true;
      }
    } catch (error) {
      console.error('Story not found in database:', error);
    }
    return false;
  };

  const deleteStoryFromDatabase = async (storyTitle) => {
    if (!isStorageAvailable()) {
      console.log('Deleting from localStorage');
      try {
        const localStories = JSON.parse(localStorage.getItem('localStories') || '[]');
        const filtered = localStories.filter(s => s.title.toLowerCase() !== storyTitle.toLowerCase());
        localStorage.setItem('localStories', JSON.stringify(filtered));
        await loadSavedStories();
        setSaveMessage('🗑️ Story deleted permanently');
        setTimeout(() => setSaveMessage(''), 3000);
        return;
      } catch (error) {
        console.error('Failed to delete story locally:', error);
        return;
      }
    }

    try {
      const key = `story:${storyTitle.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}`;
      console.log('Deleting story with key:', key);
      
      const result = await window.storage.delete(key, false);
      console.log('Delete result:', result);
      
      await loadSavedStories();
      setSaveMessage('🗑️ Story deleted permanently');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      console.error('Failed to delete story:', error);
      setSaveMessage('❌ Failed to delete story');
      setTimeout(() => setSaveMessage(''), 3000);
    }
  };

  const generateAIStory = (titleText) => {
    const lower = titleText.toLowerCase();
    const cleanTitle = titleText.replace(/story of |the |a |an /gi, '').trim();
    const isAnimal = /\b(dog|cat|lion|elephant|bird|rabbit|fox|bear|tiger|monkey|wolf|crow|eagle|parrot|deer|horse|cow|snake|turtle|fish|dolphin|owl|peacock|swan|butterfly|bee|ant)\b/i.test(lower);

    if (lower.includes('kalam') || lower.includes('abdul')) {
      return {
        title: cleanTitle,
        content: `Abdul Kalam was born in Rameswaram, a small coastal town. His father owned a boat, and young Kalam sold newspapers to support his family.\n\nDespite poverty, Kalam dreamed of building rockets. He studied hard under streetlights and never let failure discourage him.\n\nKalam became India's greatest scientist, leading missile and space programs. He turned India into a technological power.\n\nAs President, he inspired millions. His message: dreams are not seen in sleep, but are things that don't let you sleep.`,
        moral: `Abdul Kalam proved that your birth doesn't determine your destiny. With education and hard work, you can achieve anything.`,
        emoji: '🚀'
      };
    }

    if (lower.includes('krishna')) {
      return {
        title: cleanTitle,
        content: `Lord Krishna was born in prison to end tyranny. From birth, his life had divine purpose.\n\nAs a child in Vrindavan, Krishna enchanted everyone with his flute. He defeated demons and protected villagers.\n\nOn the Kurukshetra battlefield, Krishna became Arjuna's guide. He shared the eternal Bhagavad Gita wisdom.\n\nKrishna taught to do duty without attachment to results. His teachings of love guide humanity today.`,
        moral: `Krishna teaches us to perform duty selflessly. Live with devotion and righteousness in your heart.`,
        emoji: '🦚'
      };
    }

    if (lower.includes('gandhi')) {
      return {
        title: cleanTitle,
        content: `Mohandas Gandhi was a lawyer who became Mahatma. His journey began facing discrimination in South Africa.\n\nGandhi developed Satyagraha - the force of truth and non-violence as the most powerful weapon.\n\nHe led India's freedom through peaceful protests and civil disobedience. Millions joined, proving moral courage defeats force.\n\nHis philosophy inspired worldwide civil rights movements. One person with truth can transform the world.`,
        moral: `Gandhi teaches that truth and non-violence are invincible. Stand firm in principles to change the world.`,
        emoji: '🕊️'
      };
    }

    if (lower.includes('einstein')) {
      return {
        title: cleanTitle,
        content: `Young Einstein was curious about everything. Teachers called him slow, but his mind explored universes others couldn't see.\n\nWhile working at a patent office, Einstein developed theories that revolutionized physics. His imagination saw what others missed.\n\nE=mc² changed the world. Einstein proved that creativity and persistence matter more than formal education.\n\nHe taught that imagination is more important than knowledge. Question everything and never stop wondering.`,
        moral: `Einstein shows that true genius comes from curiosity and imagination. Never let others define your potential.`,
        emoji: '⚛️'
      };
    }

    if (lower.includes('edison')) {
      return {
        title: cleanTitle,
        content: `Thomas Edison failed thousands of times before inventing the light bulb. Each failure taught him something new.\n\nPeople mocked his persistence, but Edison saw each attempt as progress. "I haven't failed," he said, "I've found 10,000 ways that won't work."\n\nHis inventions illuminated the world. The phonograph, motion pictures, and countless innovations changed human life.\n\nEdison proved that genius is 1% inspiration and 99% perspiration. Success comes to those who never quit.`,
        moral: `Edison teaches that failure is part of success. Keep trying until you find the way that works.`,
        emoji: '💡'
      };
    }

    if (lower.includes('shivaji')) {
      return {
        title: cleanTitle,
        content: `Shivaji Maharaj was born in the Sahyadri mountains. From childhood, he dreamed of establishing Swarajya - self-rule for his people.\n\nAgainst the mighty Mughal Empire and Sultanates, young Shivaji built forts and trained a loyal army. He treated all religions with respect and protected the weak.\n\nHis brilliant guerrilla warfare tactics defeated larger armies. He established a just administration where farmers and common people prospered.\n\nShivaji Maharaj proved that courage, strategy, and love for your people can defeat any empire. True leadership serves the nation.`,
        moral: `Shivaji Maharaj teaches that determination and righteous purpose can overcome any obstacle. Serve your people with courage and justice.`,
        emoji: '⚔️'
      };
    }

    if (lower.includes('raman') || lower.includes('cv raman')) {
      return {
        title: cleanTitle,
        content: `C.V. Raman was fascinated by light and colors from childhood. He saw rainbows and wondered about nature's secrets.\n\nWith limited resources in India, Raman conducted groundbreaking experiments. His curiosity drove him to discover why the sky is blue.\n\nThe Raman Effect revolutionized science. He became the first Asian to win the Nobel Prize in Physics, bringing pride to India.\n\nRaman proved that brilliant science needs curiosity and dedication, not just expensive labs. Question everything and experiment fearlessly.`,
        moral: `C.V. Raman shows that curiosity and resourcefulness can achieve world-changing discoveries. Never let limited resources limit your dreams.`,
        emoji: '🔬'
      };
    }

    if (lower.includes('rani lakshmibai') || lower.includes('lakshmibai') || lower.includes('jhansi')) {
      return {
        title: cleanTitle,
        content: `Rani Lakshmibai of Jhansi learned horse riding and sword fighting alongside boys. She refused to accept limitations based on gender.\n\nWhen the British tried to annex her kingdom, the young queen refused to surrender. "I will not give up my Jhansi," she declared boldly.\n\nShe led her army into battle, fighting fearlessly with her infant son tied to her back. Her courage inspired thousands to join the freedom struggle.\n\nRani Lakshmibai became immortal as a symbol of resistance. True bravery means fighting for justice regardless of the odds.`,
        moral: `Rani Lakshmibai teaches that courage has no gender. Stand firm for your rights and inspire others through fearless action.`,
        emoji: '👑'
      };
    }

    if (lower.includes('bhagat singh')) {
      return {
        title: cleanTitle,
        content: `Bhagat Singh witnessed British atrocities as a child. While others feared, he decided to awaken the nation through revolution.\n\nHe studied philosophy and revolution deeply. His actions were calculated to inspire millions, not just create violence.\n\nFacing the gallows at age 23, Bhagat Singh smiled and kissed the rope. His sacrifice shook the British Empire more than any battle.\n\nHe proved that some ideals are worth dying for. One person's courage can ignite the flame of freedom in millions.`,
        moral: `Bhagat Singh teaches that fighting for justice requires both courage and wisdom. Live so powerfully that your sacrifice inspires generations.`,
        emoji: '🔥'
      };
    }

    if (lower.includes('teresa') || lower.includes('mother teresa')) {
      return {
        title: cleanTitle,
        content: `Mother Teresa heard a calling to serve the poorest of the poor in Calcutta's slums. She left comfort to live among the suffering.\n\nWith empty hands but a full heart, she started picking up dying people from streets. Each person deserved dignity and love.\n\nHer Missionaries of Charity spread worldwide. She proved that one person's compassion can heal countless wounded souls.\n\nMother Teresa showed that true greatness lies in serving those nobody else will serve. Love in action is more powerful than words.`,
        moral: `Mother Teresa teaches that the measure of life is how much love you give. Serve the poorest with dignity and compassion.`,
        emoji: '🙏'
      };
    }

    if (lower.includes('mandela')) {
      return {
        title: cleanTitle,
        content: `Nelson Mandela fought against apartheid in South Africa. For demanding equality, he spent 27 years in prison.\n\nIn that tiny cell, Mandela could have become bitter. Instead, he emerged with forgiveness and vision for unity.\n\nHe became South Africa's first Black president and chose reconciliation over revenge. His wisdom healed a divided nation.\n\nMandela proved that freedom requires sacrifice, and true leadership requires forgiveness. Long imprisonment cannot imprison a determined spirit.`,
        moral: `Mandela teaches that forgiveness is stronger than hatred. Transform suffering into wisdom and lead with reconciliation.`,
        emoji: '✊'
      };
    }

    if (lower.includes('subhash') || lower.includes('bose') || lower.includes('netaji')) {
      return {
        title: cleanTitle,
        content: `Subhash Chandra Bose believed India's freedom required bold action. When others negotiated, he chose to fight.\n\nHe escaped British surveillance and traveled secretly across continents. His Azad Hind Fauj challenged the British Empire militarily.\n\n"Give me blood, and I will give you freedom," he declared. His fearless leadership inspired thousands to join the armed struggle.\n\nNetaji proved that different paths serve the same goal. When you believe in a cause, no obstacle is too great.`,
        moral: `Netaji Subhash Chandra Bose teaches that freedom demands sacrifice. Fight with courage when justice calls for action.`,
        emoji: '🦁'
      };
    }

    if (lower.includes('vivekananda') || lower.includes('swami')) {
      return {
        title: cleanTitle,
        content: `Swami Vivekananda questioned everything until he found truth. His guru Ramakrishna showed him the divine in every being.\n\nAt the Parliament of Religions in Chicago, this young monk from India mesmerized the world with profound wisdom.\n\nHe taught that strength is life and weakness is death. Serve humanity, for service to man is service to God.\n\nVivekananda awakened India's youth to their potential. One person with conviction can inspire millions to arise and discover their power.`,
        moral: `Swami Vivekananda teaches that your true strength lies within. Arise, awake, and stop not till the goal is reached.`,
        emoji: '🧘'
      };
    }

    if (lower.includes('ramanujan')) {
      return {
        title: cleanTitle,
        content: `Srinivasa Ramanujan saw mathematics in his dreams. With no formal training, he filled notebooks with revolutionary theorems.\n\nFrom a poor family in Tamil Nadu, Ramanujan wrote to Cambridge professors. They recognized genius and brought him to England.\n\nHis intuitive mathematical discoveries still amaze scholars today. He proved that brilliance needs no formal credentials.\n\nRamanujan showed that divine inspiration and dedication can achieve what years of study cannot. Trust your unique vision.`,
        moral: `Ramanujan teaches that true genius comes from within. Your background doesn't determine your potential - your passion does.`,
        emoji: '∞'
      };
    }

    if (isAnimal) {
      const animalMatch = lower.match(/\b(dog|cat|lion|elephant|bird|crow|eagle|owl|peacock|swan|butterfly|bee|ant|fox|rabbit|bear|tiger|monkey|wolf|deer|horse|turtle|dolphin)\b/);
      const animalType = animalMatch ? animalMatch[0] : 'creature';

      const animalStories = {
        crow: {
          content: `In a town lived a clever crow. This crow observed, learned, and solved problems.\n\nOne hot day, the crow found a pitcher with water at the bottom. Its beak couldn't reach the water.\n\nInstead of giving up, the crow gathered pebbles and dropped them in one by one. The water level rose.\n\nFinally the crow could drink. Other birds learned that intelligence and patience solve any problem.`,
          moral: `The crow teaches that intelligence and persistence solve problems brute force cannot. Think creatively and work patiently.`,
          emoji: '🐦'
        },
        dog: {
          content: `In a neighborhood lived a loyal dog named ${cleanTitle}. Every day, ${cleanTitle} waited for owner Sarah.\n\nOne stormy night, Sarah didn't come home. ${cleanTitle} sensed danger and ran into the rain.\n\n${cleanTitle} found Sarah trapped under a tree, cold and scared. He barked until villagers came with help.\n\nThanks to ${cleanTitle}'s loyalty, Sarah was rescued. True friendship means never abandoning loved ones.`,
          moral: `Dogs teach unconditional loyalty. Like ${cleanTitle}, true friends stand by you without hesitation.`,
          emoji: '🐕'
        },
        lion: {
          content: `A mighty lion ruled the savanna. All animals feared his power and strength.\n\nOne day a tiny mouse ran over his paw. Angry, he caught it, but the mouse begged for mercy.\n\nThe lion laughed but let it go. Later, trapped in a net, the mouse gnawed the ropes and freed him.\n\nThe lion learned kindness returns when needed most. Even the smallest can be the greatest help.`,
          moral: `True strength includes kindness. Never judge by size - everyone has unique gifts to offer.`,
          emoji: '🦁'
        },
        elephant: {
          content: `A wise elephant lived in the jungle, respected by all for strength and memory.\n\nDuring a drought, ${cleanTitle} remembered a hidden water source from years ago. The elephant led all animals there.\n\nWhen hunters came, ${cleanTitle} protected the young by forming a protective circle with other elephants.\n\nThe elephant taught that true leadership means serving others. Use your strength to protect, not dominate.`,
          moral: `${cleanTitle} shows that real power lies in protection and service. Lead with compassion and memory of wisdom.`,
          emoji: '🐘'
        },
        butterfly: {
          content: `A caterpillar named ${cleanTitle} crawled slowly, watching beautiful butterflies fly above.\n\n"I'll never be like them," ${cleanTitle} thought sadly. But nature had a plan for transformation.\n\nInside a cocoon, ${cleanTitle} changed completely. The process was difficult and took time.\n\nFinally, ${cleanTitle} emerged as a stunning butterfly. Patience through change creates beauty.`,
          moral: `The butterfly teaches that transformation takes time. Trust the process and emerge stronger and more beautiful.`,
          emoji: '🦋'
        },
        owl: {
          content: `In the forest lived ${cleanTitle}, a wise owl who observed everything silently.\n\nAnimals sought ${cleanTitle}'s advice. The owl listened carefully before speaking, seeing what others missed.\n\nOne night, when animals argued loudly, ${cleanTitle} remained silent. When calm returned, the owl shared wisdom everyone needed.\n\nThe forest learned: those who watch and listen carefully speak the truest words.`,
          moral: `${cleanTitle} teaches that wisdom comes from observation and listening. Speak less, observe more, and choose words carefully.`,
          emoji: '🦉'
        },
        ant: {
          content: `A tiny ant named ${cleanTitle} worked steadily every day, carrying loads twice its size.\n\nOther insects rested in summer, but ${cleanTitle} and fellow ants stored food for winter.\n\nWhen winter came, those who rested now struggled. The ants shared their abundance with humility.\n\n${cleanTitle} proved that consistent small efforts create abundance. Planning ahead prevents future hardship.`,
          moral: `The ant teaches that discipline and preparation secure the future. Small daily efforts compound into great success.`,
          emoji: '🐜'
        }
      };

      if (animalStories[animalType]) {
        return { title: cleanTitle, ...animalStories[animalType] };
      }

      return {
        title: cleanTitle,
        content: `In nature lived ${cleanTitle}, a wonderful ${animalType} with special abilities.\n\n${cleanTitle} faced many challenges but never gave up. Using intelligence and courage, every problem was solved.\n\nThrough determination, ${cleanTitle} helped many others and became a hero to all.\n\nEveryone learned that true character shows in difficult moments. Be brave like ${cleanTitle}.`,
        moral: `${cleanTitle} teaches that courage and kindness make us heroes. Help others to discover your true strength.`,
        emoji: '🦊'
      };
    }

    const themes = [
      { content: `${cleanTitle} grew up in a village where opportunities were scarce. But ${cleanTitle} believed deeply in education's transformative power.\n\nWhen the only school closed due to lack of funds, ${cleanTitle} started teaching younger children under a banyan tree with borrowed books.\n\nWord spread about the passionate teacher. Donations poured in from neighboring towns. The school reopened bigger and better than before.\n\n${cleanTitle}'s determination transformed the entire community. Many of those students became doctors, teachers, and leaders who returned to help others.`, moral: `${cleanTitle} proves that one person's determination can light up countless lives. When you refuse to accept defeat, you inspire an entire generation.`, emoji: '📚' },
      { content: `In a busy city, ${cleanTitle} noticed elderly neighbors sitting alone every evening, forgotten by their families.\n\n${cleanTitle} started spending time with them, listening to their stories and sharing meals. What began as simple kindness grew into deep friendships.\n\nWhen ${cleanTitle} fell seriously sick, those same elderly neighbors cared with love, bringing medicine and comfort daily.\n\n${cleanTitle} learned that the love and kindness you give always finds its way back. True wealth isn't money—it's the relationships nurtured with genuine care.`, moral: `Like ${cleanTitle}, when you give kindness freely without expecting returns, you build communities that support you. Love creates bonds stronger than blood.`, emoji: '❤️' },
      { content: `${cleanTitle} worked at a place where everyone complained about conditions but no one took action to improve their situation.\n\nWhile colleagues complained, ${cleanTitle} spent every evening for two years learning new skills, reading, and preparing for opportunities.\n\nFinally, ${cleanTitle} secured a better position at a thriving company. Six months later, ${cleanTitle} returned to hire former colleagues who were still complaining.\n\n${cleanTitle} taught everyone that change must come from within. Success belongs to those who work silently toward their goals.`, moral: `${cleanTitle} shows that transformation requires consistent dedication. Don't wait for circumstances to change—create your own opportunities through focused effort.`, emoji: '🎯' },
    ];

    const firstChar = cleanTitle.toLowerCase().charCodeAt(0);
    const titleLength = cleanTitle.length;
    const complexHash = (firstChar * 7 + titleLength * 13 + cleanTitle.split('').reduce((acc, char, i) => acc + char.charCodeAt(0) * (i + 1), 0)) % themes.length;
    const selected = themes[complexHash];

    return { title: cleanTitle, content: selected.content, moral: selected.moral, emoji: selected.emoji };
  };

  const generateMultipleImages = async (storyData) => {
    const paragraphs = storyData.content.split('\n\n');
    const imagePrompts = [
      `${storyData.title} story opening storybook illustration`,
      ...paragraphs.map((p, i) => `${storyData.title} scene ${i + 1} storybook art`),
      `${storyData.title} moral ending inspirational illustration`
    ];

    const images = imagePrompts.map((prompt, index) => {
      const seed = Date.now() + index * 1234;
      return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1200&height=800&seed=${seed}&nologo=true&enhance=true`;
    });

    setSceneImages(images);
  };

  const generateImage = async (titleText) => {
    setImageLoading(true);
    setTimeout(() => {
      try {
        const imagePrompt = `${titleText} beautiful storybook illustration colorful`;
        const seed = Date.now();
        const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt)}?width=1200&height=800&seed=${seed}&nologo=true`;
        setGeneratedImage(imageUrl);
        setImageLoading(false);
      } catch (error) {
        setGeneratedImage('');
        setImageLoading(false);
      }
    }, 1500);
  };

  const speakStory = () => {
    if (!story) return;
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    } else {
      const textToSpeak = `${story.title}. ${story.content}. Moral: ${story.moral}`;
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.rate = 0.9;
      utterance.pitch = 1.1;
      utterance.volume = 1;
      utterance.onend = () => setIsPlaying(false);
      window.speechSynthesis.speak(utterance);
      setIsPlaying(true);
    }
  };

  const getVideoScenes = () => {
    if (!story) return [];
    const paragraphs = story.content.split('\n\n');
    return [
      { type: 'title', text: story.title, duration: 3000, imageIndex: 0 },
      ...paragraphs.map((p, i) => ({ type: 'story', text: p, duration: 8000, imageIndex: i + 1 })),
      { type: 'moral', text: story.moral, duration: 5000, imageIndex: paragraphs.length + 1 }
    ];
  };

  const playVideo = () => {
    if (!story) return;
    setShowVideoPlayer(true);
    setVideoPlaying(true);
    setCurrentScene(0);
    setVideoProgress(0);
    window.speechSynthesis.cancel();
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);

    const fullText = `${story.title}. ${story.content}. Moral: ${story.moral}`;
    const utterance = new SpeechSynthesisUtterance(fullText);
    utterance.rate = 0.85;
    utterance.onend = () => {
      setVideoPlaying(false);
      if (videoIntervalRef.current) clearInterval(videoIntervalRef.current);
    };
    window.speechSynthesis.speak(utterance);

    const scenes = getVideoScenes();
    let sceneIndex = 0;
    let sceneStartTime = Date.now();

    videoIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - sceneStartTime;
      const currentSceneDuration = scenes[sceneIndex]?.duration || 5000;
      const totalDuration = scenes.reduce((acc, s) => acc + s.duration, 0);
      const currentProgress = scenes.slice(0, sceneIndex).reduce((acc, s) => acc + s.duration, 0) + elapsed;
      setVideoProgress(Math.min((currentProgress / totalDuration) * 100, 100));

      if (elapsed >= currentSceneDuration) {
        sceneIndex++;
        sceneStartTime = Date.now();
        if (sceneIndex < scenes.length) {
          setCurrentScene(sceneIndex);
        } else {
          clearInterval(videoIntervalRef.current);
          setVideoPlaying(false);
        }
      }
    }, 50);
  };

  const pauseVideo = () => {
    setVideoPlaying(false);
    window.speechSynthesis.pause();
    if (videoIntervalRef.current) clearInterval(videoIntervalRef.current);
  };

  const resumeVideo = () => {
    setVideoPlaying(true);
    window.speechSynthesis.resume();
  };

  const stopVideo = () => {
    setVideoPlaying(false);
    setShowVideoPlayer(false);
    setCurrentScene(0);
    setVideoProgress(0);
    window.speechSynthesis.cancel();
    if (videoIntervalRef.current) clearInterval(videoIntervalRef.current);
  };

  useEffect(() => {
    return () => {
      if (videoIntervalRef.current) clearInterval(videoIntervalRef.current);
      window.speechSynthesis.cancel();
    };
  }, []);

  const generateStory = async () => {
    if (!title.trim()) {
      alert('Please enter a story title!');
      return;
    }

    const foundInDb = await loadStoryFromDatabase(title);
    if (foundInDb) {
      return;
    }

    setLoading(true);
    setGeneratedImage('');
    setShowVideoPlayer(false);
    setSceneImages([]);

    generateImage(title);

    setTimeout(() => {
      const generatedStory = generateAIStory(title);
      setStory(generatedStory);
      generateMultipleImages(generatedStory);
      setLoading(false);
    }, 2000);
  };

  const scenes = story ? getVideoScenes() : [];
  const currentSceneData = scenes[currentScene];
  const currentSceneImage = sceneImages[currentSceneData?.imageIndex];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-3 sm:p-4 md:p-8 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-5 sm:top-20 sm:left-10 w-48 h-48 sm:w-72 sm:h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute top-20 right-5 sm:top-40 sm:right-10 w-48 h-48 sm:w-72 sm:h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-10 left-20 sm:-bottom-20 sm:left-40 w-48 h-48 sm:w-72 sm:h-72 bg-indigo-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(300px, -500px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-4000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        @keyframes shimmer {
          0% { background-position: -1000px 0; }
          100% { background-position: 1000px 0; }
        }
        .animate-shimmer {
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
          background-size: 1000px 100%;
          animation: shimmer 3s infinite;
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        .animate-float {
          animation: float 3s ease-in-out infinite;
        }
        @keyframes glow {
          0%, 100% { box-shadow: 0 0 20px rgba(147, 51, 234, 0.5); }
          50% { box-shadow: 0 0 40px rgba(236, 72, 153, 0.8); }
        }
        .animate-glow {
          animation: glow 2s ease-in-out infinite;
        }
      `}</style>

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-12 relative">
          <div className="inline-block relative">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-pink-400 blur-3xl opacity-30 animate-pulse"></div>
            <div className="relative flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-4">
              <Wand2 className="w-10 h-10 sm:w-14 sm:h-14 text-purple-600 animate-float" style={{filter: 'drop-shadow(0 4px 20px rgba(147, 51, 234, 0.6))'}} />
              <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 text-transparent bg-clip-text" style={{letterSpacing: '-0.02em'}}>
                AI Story Generator
              </h1>
              <Sparkles className="w-10 h-10 sm:w-14 sm:h-14 text-pink-600 animate-spin" style={{animationDuration: '3s', filter: 'drop-shadow(0 4px 20px rgba(236, 72, 153, 0.6))'}} />
            </div>
          </div>
          <p className="text-base sm:text-lg md:text-xl text-gray-1000 font-semibold mt-5 px-5">
            ✨ Create magical stories with AI • Beautiful images • Animated videos • Save forever! ✨
          </p>
        </div>

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4 backdrop-blur-md">
            <div className="bg-gradient-to-br from-white to-pink-50 rounded-3xl p-6 sm:p-10 max-w-md w-full shadow-2xl transform border-4 border-pink-300" style={{boxShadow: '0 25px 80px rgba(236, 72, 153, 0.4)'}}>
              <div className="text-center mb-6">
                <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-br from-red-400 via-red-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse shadow-2xl">
                  <Trash2 className="w-10 h-10 sm:w-12 sm:h-12 text-white" />
                </div>
                <h3 className="text-3xl sm:text-4xl font-black text-gray-800 mb-3">Delete Story?</h3>
                <div className="h-2 w-32 bg-gradient-to-r from-red-400 via-pink-400 to-red-400 mx-auto rounded-full"></div>
              </div>
              
              <div className="bg-gradient-to-br from-red-50 to-pink-50 rounded-2xl p-6 sm:p-8 mb-6 sm:mb-8 border-4 border-red-200 shadow-inner">
                <p className="text-gray-700 text-center text-base sm:text-lg font-semibold mb-3">
                  Are you sure you want to delete
                </p>
                <p className="font-black text-xl sm:text-2xl text-red-600 text-center break-words mb-4">
                  "{deleteConfirm}"
                </p>
                <div className="flex items-center justify-center gap-2 text-amber-600">
                  <span className="text-2xl sm:text-3xl">⚠️</span>
                  <p className="text-center font-bold text-sm sm:text-base">
                    This action cannot be undone!
                  </p>
                </div>
              </div>
              
              <div className="flex gap-3 sm:gap-4">
                <button
                  onClick={() => {
                    deleteStoryFromDatabase(deleteConfirm);
                    setDeleteConfirm(null);
                  }}
                  className="flex-1 px-4 sm:px-8 py-4 sm:py-5 bg-gradient-to-r from-red-500 via-red-600 to-red-700 hover:from-red-600 hover:via-red-700 hover:to-red-800 text-white rounded-2xl font-black transition-all hover:scale-105 shadow-2xl text-base sm:text-xl flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-5 h-5 sm:w-6 sm:h-6" />
                  Delete
                </button>
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 px-4 sm:px-8 py-4 sm:py-5 bg-gradient-to-r from-gray-500 via-gray-600 to-gray-700 hover:from-gray-600 hover:via-gray-700 hover:to-gray-800 text-white rounded-2xl font-black transition-all hover:scale-105 shadow-2xl text-base sm:text-xl flex items-center justify-center gap-2"
                >
                  <X className="w-5 h-5 sm:w-6 sm:h-6" />
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Input Section */}
        <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-2xl p-6 sm:p-8 md:p-12 mb-8 sm:mb-12 border-4 border-purple-200" style={{boxShadow: '0 20px 60px rgba(147, 51, 234, 0.3)'}}>
          <label className="block text-xl sm:text-2xl font-black text-transparent bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text mb-4 sm:mb-6">
            ✍️ Enter Your Story Title
          </label>
          <div className="flex flex-col md:flex-row gap-3 sm:gap-4">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && generateStory()}
              placeholder="Try: Krishna, Einstein, Lion, Your Name..."
              className="flex-1 px-4 sm:px-6 py-4 sm:py-5 border-4 border-purple-300 rounded-2xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-200 text-base sm:text-xl font-semibold shadow-lg transition-all"
              style={{background: 'linear-gradient(to bottom, #ffffff, #faf5ff)'}}
            />
            <button
              onClick={generateStory}
              disabled={loading}
              className="px-6 sm:px-10 py-4 sm:py-5 rounded-2xl font-black text-base sm:text-xl text-white shadow-2xl transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 sm:gap-3 whitespace-nowrap"
              style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', boxShadow: '0 10px 40px rgba(102, 126, 234, 0.5)'}}
            >
              {loading ? (
                <>
                  <RefreshCw className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" />
                  <span className="hidden sm:inline">Creating Magic...</span>
                  <span className="sm:hidden">Creating...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5 sm:w-6 sm:h-6" />
                  Generate Story
                </>
              )}
            </button>
          </div>
          
          {saveMessage && (
            <div className="mt-4 sm:mt-6 p-4 sm:p-5 bg-gradient-to-r from-green-100 to-emerald-100 border-4 border-green-400 rounded-2xl text-center font-black text-green-700 text-sm sm:text-lg shadow-lg animate-pulse">
              {saveMessage}
            </div>
          )}
        </div>

        {/* Saved Stories Toggle Button */}
        {savedStories.length > 0 && (
          <div className="text-center mb-8 sm:mb-12">
            <button
              onClick={() => setShowSavedStories(!showSavedStories)}
              className="px-6 sm:px-12 py-4 sm:py-6 rounded-3xl font-black text-base sm:text-xl text-white shadow-2xl transition-all hover:scale-110 flex items-center gap-3 sm:gap-4 mx-auto"
              style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', boxShadow: '0 15px 50px rgba(102, 126, 234, 0.5)'}}
            >
              <Database className="w-6 h-6 sm:w-8 sm:h-8" />
              <span className="hidden sm:inline">{showSavedStories ? '🔒 Hide Library' : `📚 My Story Library (${savedStories.length})`}</span>
              <span className="sm:hidden">{showSavedStories ? 'Hide' : `Library (${savedStories.length})`}</span>
              <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 animate-pulse" />
            </button>
          </div>
        )}

        {/* Saved Stories Section */}
        {showSavedStories && savedStories.length > 0 && (
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-2xl p-6 sm:p-8 md:p-12 mb-8 sm:mb-12 border-4 border-purple-300" style={{boxShadow: '0 25px 70px rgba(147, 51, 234, 0.4)'}}>
            <div className="flex items-center justify-between mb-6 sm:mb-8 pb-4 sm:pb-6 border-b-4 border-purple-200">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="p-3 sm:p-4 bg-gradient-to-br from-purple-500 via-pink-500 to-indigo-500 rounded-2xl shadow-2xl animate-pulse">
                  <Database className="w-6 h-6 sm:w-10 sm:h-10 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl sm:text-3xl md:text-4xl font-black bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 text-transparent bg-clip-text">
                    📚 My Library
                  </h3>
                  <p className="text-sm sm:text-base md:text-lg text-gray-600 font-semibold mt-1">{savedStories.length} stories saved</p>
                </div>
              </div>
              <button
                onClick={() => setShowSavedStories(false)}
                className="p-2 sm:p-4 hover:bg-red-100 rounded-2xl transition-all text-gray-500 hover:text-red-600 hover:scale-110"
              >
                <X className="w-6 h-6 sm:w-10 sm:h-10" />
              </button>
            </div>
            
            <div className="grid gap-4 sm:gap-6">
              {savedStories.map((savedStory, idx) => (
                <div
                  key={idx}
                  className="group bg-gradient-to-r from-white to-purple-50 hover:from-purple-100 hover:to-pink-100 rounded-2xl p-4 sm:p-6 border-4 border-purple-200 hover:border-purple-400 shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer transform hover:scale-102"
                  onClick={() => {
                    loadStoryFromDatabase(savedStory.title);
                    setShowSavedStories(false);
                  }}
                >
                  <div className="flex items-center gap-3 sm:gap-6">
                    <div className="flex-shrink-0 w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-purple-400 via-pink-400 to-indigo-400 rounded-2xl flex items-center justify-center text-white font-black text-lg sm:text-2xl shadow-xl group-hover:scale-110 transition-transform">
                      {idx + 1}
                    </div>
                    
                    <div className="flex-shrink-0 text-4xl sm:text-7xl group-hover:scale-125 transition-transform duration-300">
                      {savedStory.emoji}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h4 className="font-black text-xl sm:text-2xl md:text-3xl text-gray-800 group-hover:text-purple-600 transition-colors mb-1 sm:mb-2 truncate">
                        {savedStory.title}
                      </h4>
                      <p className="text-xs sm:text-sm md:text-base text-gray-600 font-semibold">
                        💾 {new Date(savedStory.timestamp).toLocaleDateString()}
                      </p>
                      <p className="text-purple-600 font-bold mt-1 sm:mt-2 text-xs sm:text-sm">👆 Click to view</p>
                    </div>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirm(savedStory.title);
                      }}
                      className="flex-shrink-0 px-3 sm:px-6 py-2 sm:py-4 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl font-black transition-all hover:scale-110 hover:shadow-2xl flex items-center gap-1 sm:gap-2"
                    >
                      <Trash2 className="w-4 h-4 sm:w-6 sm:h-6" />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Story Display */}
        {story && !showVideoPlayer && (
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-2xl p-6 sm:p-8 md:p-12 space-y-6 sm:space-y-8 border-4 border-purple-200" style={{boxShadow: '0 25px 70px rgba(147, 51, 234, 0.4)'}}>
            <div className="border-b-4 border-purple-300 pb-4 sm:pb-6 text-center">
              <div className="text-6xl sm:text-8xl mb-4 animate-float">{story.emoji}</div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 text-transparent bg-clip-text px-4">
                {story.title}
              </h2>
            </div>

            <div className="flex gap-2 sm:gap-4 justify-center flex-wrap">
              <button
                onClick={speakStory}
                className="flex items-center gap-2 sm:gap-3 px-4 sm:px-8 py-3 sm:py-5 rounded-2xl font-black text-sm sm:text-xl text-white shadow-2xl transition-all hover:scale-110"
                style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', boxShadow: '0 10px 40px rgba(102, 126, 234, 0.5)'}}
              >
                {isPlaying ? <VolumeX size={20} className="sm:w-7 sm:h-7" /> : <Volume2 size={20} className="sm:w-7 sm:h-7" />}
                <span className="hidden sm:inline">{isPlaying ? 'Stop Audio' : '🎵 Play Audio'}</span>
                <span className="sm:hidden">{isPlaying ? 'Stop' : 'Audio'}</span>
              </button>
              <button
                onClick={playVideo}
                className="flex items-center gap-2 sm:gap-3 px-4 sm:px-8 py-3 sm:py-5 rounded-2xl font-black text-sm sm:text-xl text-white shadow-2xl transition-all hover:scale-110"
                style={{background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', boxShadow: '0 10px 40px rgba(240, 147, 251, 0.5)'}}
              >
                <Play size={20} className="sm:w-7 sm:h-7" />
                <span className="hidden sm:inline">🎬 Play Video</span>
                <span className="sm:hidden">Video</span>
              </button>
              <button
                onClick={saveStoryToDatabase}
                className="flex items-center gap-2 sm:gap-3 px-4 sm:px-8 py-3 sm:py-5 rounded-2xl font-black text-sm sm:text-xl text-white shadow-2xl transition-all hover:scale-110"
                style={{background: 'linear-gradient(135deg, #00c853 0%, #00e676 100%)', boxShadow: '0 10px 40px rgba(0, 200, 83, 0.5)'}}
              >
                <Save size={20} className="sm:w-7 sm:h-7" />
                <span className="hidden sm:inline">💾 Save</span>
                <span className="sm:hidden">Save</span>
              </button>
            </div>

            <div className="relative">
              {imageLoading && (
                <div className="flex flex-col items-center bg-gradient-to-br from-purple-200 to-pink-200 rounded-3xl p-12 sm:p-20 border-4 border-purple-300">
                  <Loader className="w-12 h-12 sm:w-16 sm:h-16 text-purple-600 animate-spin mb-4 sm:mb-6" />
                  <p className="text-gray-700 font-black text-lg sm:text-2xl">Creating magical image...</p>
                </div>
              )}
              {!imageLoading && generatedImage && (
                <div className="rounded-3xl overflow-hidden shadow-2xl border-4 sm:border-8 border-purple-300 transform hover:scale-105 transition-transform">
                  <img
                    src={generatedImage}
                    alt={story.title}
                    className="w-full h-auto object-cover"
                    style={{minHeight: '250px', backgroundColor: '#f3e8ff'}}
                    onError={() => setGeneratedImage('')}
                  />
                </div>
              )}
              {!imageLoading && !generatedImage && (
                <div className="flex justify-center items-center bg-gradient-to-br from-purple-200 via-pink-200 to-indigo-200 rounded-3xl p-12 sm:p-24 border-4 sm:border-8 border-purple-300">
                  <div className="text-6xl sm:text-9xl animate-float">{story.emoji}</div>
                </div>
              )}
            </div>

            <div className="prose max-w-none">
              <h3 className="text-2xl sm:text-3xl font-black text-transparent bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3">
                <BookOpen className="w-6 h-6 sm:w-8 sm:h-8 text-purple-600" />
                The Story
              </h3>
              <div className="text-gray-800 leading-relaxed space-y-4 sm:space-y-6 text-base sm:text-lg md:text-xl font-medium">
                {story.content.split('\n\n').map((paragraph, idx) => (
                  <p key={idx} className="bg-white p-4 sm:p-6 rounded-2xl shadow-md border-2 border-purple-100" style={{background: 'linear-gradient(to bottom, #ffffff, #faf5ff)'}}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-r from-purple-100 via-pink-100 to-indigo-100 rounded-3xl p-6 sm:p-8 border-l-4 sm:border-l-8 border-purple-600 shadow-xl">
              <h3 className="text-2xl sm:text-3xl font-black text-purple-800 mb-3 sm:mb-4 flex items-center gap-2 sm:gap-3">
                <Sparkles className="w-6 h-6 sm:w-8 sm:h-8" />
                Moral
              </h3>
              <p className="text-gray-800 text-lg sm:text-xl md:text-2xl font-bold italic">{story.moral}</p>
            </div>
          </div>
        )}

        {/* Video Player */}
        {showVideoPlayer && story && (
          <div className="bg-black rounded-3xl overflow-hidden shadow-2xl mb-8">
            <div className="relative flex items-center justify-center p-6 sm:p-12" style={{minHeight: '400px', maxHeight: '600px'}}>
              {currentSceneImage && (
                <img
                  src={currentSceneImage}
                  alt="Scene"
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{opacity: 0.4, filter: 'blur(3px)'}}
                  onError={(e) => e.target.style.display = 'none'}
                />
              )}
              <div className="absolute inset-0" style={{background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.5), rgba(240, 147, 251, 0.5)'}}></div>

              <div className="relative z-10 max-w-4xl px-4">
                {currentSceneData?.type === 'title' && (
                  <div className="text-center">
                    <div className="text-6xl sm:text-9xl mb-4 sm:mb-6 animate-float">{story.emoji}</div>
                    <h2 className="text-3xl sm:text-4xl md:text-6xl font-bold text-white mb-2 sm:mb-4" style={{textShadow: '3px 3px 10px rgba(0,0,0,0.8)'}}>{currentSceneData.text}</h2>
                    <p className="text-xl sm:text-2xl md:text-3xl text-purple-200" style={{textShadow: '2px 2px 8px rgba(0,0,0,0.6)'}}>✨ AI Generated Story ✨</p>
                  </div>
                )}

                {currentSceneData?.type === 'story' && (
                  <div className="p-6 sm:p-12 rounded-3xl" style={{backgroundColor: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(20px)', border: '4px solid rgba(255, 255, 255, 0.3)', boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'}}>
                    <div className="text-4xl sm:text-6xl text-center mb-4 sm:mb-6">{story.emoji}</div>
                    <p className="text-xl sm:text-2xl md:text-3xl text-white leading-relaxed text-center" style={{textShadow: '2px 2px 8px rgba(0,0,0,0.8)'}}>{currentSceneData.text}</p>
                  </div>
                )}

                {currentSceneData?.type === 'moral' && (
                  <div className="text-center">
                    <Sparkles className="w-16 h-16 sm:w-20 sm:h-20 text-yellow-400 mx-auto mb-4 sm:mb-6 animate-pulse" style={{filter: 'drop-shadow(0 8px 30px rgba(250, 204, 21, 0.8))'}} />
                    <h3 className="text-3xl sm:text-4xl md:text-5xl font-bold text-yellow-300 mb-6 sm:mb-8" style={{textShadow: '3px 3px 10px rgba(0,0,0,0.8)'}}>🌟 Moral of the Story 🌟</h3>
                    <div className="p-6 sm:p-12 rounded-3xl" style={{backgroundColor: 'rgba(255, 215, 0, 0.4)', backdropFilter: 'blur(20px)', border: '4px solid rgba(255, 215, 0, 0.7)', boxShadow: '0 20px 60px rgba(250, 204, 21, 0.5)'}}>
                      <p className="text-xl sm:text-2xl md:text-3xl text-white leading-relaxed italic" style={{textShadow: '2px 2px 8px rgba(0,0,0,0.8)'}}>{currentSceneData.text}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 sm:p-6" style={{background: 'linear-gradient(to right, #1a1a1a, #2d2d2d)'}}>
              <div className="w-full h-2 bg-gray-700 rounded-full mb-4 sm:mb-6">
                <div className="h-full transition-all rounded-full" style={{width: `${videoProgress}%`, background: 'linear-gradient(to right, #f093fb, #f5576c)', boxShadow: '0 0 20px rgba(240, 147, 251, 0.8)'}}></div>
              </div>
              <div className="flex items-center justify-between flex-wrap gap-3 sm:gap-4">
                <div className="flex gap-3 sm:gap-4">
                  <button
                    onClick={videoPlaying ? pauseVideo : resumeVideo}
                    className="p-3 sm:p-4 rounded-full text-white shadow-lg transition-all hover:scale-110"
                    style={{background: 'linear-gradient(135deg, #f093fb, #f5576c)', boxShadow: '0 8px 25px rgba(240, 147, 251, 0.6)'}}
                  >
                    {videoPlaying ? <Pause size={20} className="sm:w-7 sm:h-7" /> : <Play size={20} className="sm:w-7 sm:h-7" />}
                  </button>
                  <button
                    onClick={stopVideo}
                    className="px-4 sm:px-6 py-3 sm:py-4 rounded-full text-white font-bold transition-all hover:scale-105 text-sm sm:text-base"
                    style={{background: 'linear-gradient(135deg, #4a4a4a, #2d2d2d)', boxShadow: '0 6px 20px rgba(45, 45, 45, 0.6)'}}
                  >
                    ⏹️ Stop
                  </button>
                </div>
                <div className="flex items-center gap-2 sm:gap-4 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-full text-sm sm:text-base" style={{backgroundColor: 'rgba(255, 255, 255, 0.1)', backdropFilter: 'blur(10px)'}}>
                  <Volume2 size={20} className="sm:w-6 sm:h-6" color="#f5576c" />
                  <span className="font-bold">Scene {currentScene + 1}/{scenes.length}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!story && !loading && (
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-2xl p-12 sm:p-16 text-center border-4 border-purple-200" style={{boxShadow: '0 25px 70px rgba(147, 51, 234, 0.4)'}}>
            <Sparkles className="w-16 h-16 sm:w-24 sm:h-24 text-purple-400 mx-auto mb-4 sm:mb-6 animate-pulse" />
            <h3 className="text-2xl sm:text-3xl md:text-4xl font-black text-transparent bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text mb-3 sm:mb-4">
              No Story Yet
            </h3>
            <p className="text-gray-700 text-lg sm:text-xl md:text-2xl font-semibold mb-2 sm:mb-3">Enter any name and watch AI create magic!</p>
            <p className="text-gray-600 text-base sm:text-lg">💾 All stories are automatically saved in your library</p>
          </div>
        )}
      </div>
    </div>
  );
}