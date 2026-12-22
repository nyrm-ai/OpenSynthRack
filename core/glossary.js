'use strict';
// Plain-English dictionary for OpenSynthRack. Every technical audio or synth term
// used in module help or lessons should have an entry here, linked to a simple
// yNN (or xNN) demo so beginners can hear what the word actually means.
const Glossary = (() => {
  const raw = [
    {
      id: 'audio', title: 'Audio signal', aliases: ['audio', 'audio signal'],
      plain: 'The actual sound you can hear — like music flowing through a speaker wire. Amber cables carry audio from sound makers, through effects, and finally into an output box.',
      hear: 'y01', related: ['cv', 'gate', 'patch']
    },
    {
      id: 'cv', title: 'CV (Control Voltage)', aliases: ['control voltage', 'control signal', 'control signals', 'CV'],
      plain: 'An invisible moving hand that turns knobs for you while the music plays. You never hear a CV cable directly; instead, blue CV cables wiggle pitch, brightness, or volume automatically.',
      hear: 'y23', related: ['audio', 'gate', 'lfo', 'envelope']
    },
    {
      id: 'gate', title: 'Gate', aliases: ['gate', 'gates', 'rising edge'],
      plain: 'An on/off switch sent over a coral cable — like holding down a piano key and letting go. When a gate turns on, a note or drum hit starts; when it turns off, the note begins to fade out.',
      hear: 'y26', related: ['trigger', 'envelope', 'clock']
    },
    {
      id: 'trigger', title: 'Trigger / Pulse', aliases: ['trigger', 'triggers', 'pulse', 'pulses'],
      plain: 'A tiny, brief tap of a gate — like tapping a drum once instead of holding a key down. Clocks send steady pulses to keep sequencers and drums marching in time.',
      hear: 'y16', related: ['gate', 'clock']
    },
    {
      id: 'patch', title: 'Patch / Patching', aliases: ['patch', 'patching', 'patched', 'repatch'],
      plain: 'Connecting boxes together with virtual cables so signals flow from one box to the next. A finished set of boxes and wires is also called a "patch".',
      hear: 'y01', related: ['audio', 'cv', 'gate']
    },
    {
      id: 'bypass', title: 'Bypass', aliases: ['bypass', 'bypassed', 'bypassing'],
      plain: 'Temporarily skipping a box so you can hear the original sound without it — like stepping on a guitar pedal to turn it off and compare.',
      hear: 'y32', related: ['blend', 'patch']
    },
    {
      id: 'blend', title: 'Blend (Dry / Wet)', aliases: ['dry/wet', 'blend', 'wet signal', 'dry'],
      plain: 'The mix between the untouched original sound ("dry") and the processed effect sound ("wet"). At 0% you hear only the original; at 100% you hear only the effect.',
      hear: 'y43', related: ['bypass', 'feedback']
    },
    {
      id: 'feedback', title: 'Feedback', aliases: ['feedback'],
      plain: 'Sending a little bit of an effect’s output back into its own input so the sound repeats or rings longer. Higher feedback means more echoes or a longer ringing tail.',
      hear: 'y43', related: ['echo', 'comb', 'phaser']
    },
    {
      id: 'subrack', title: 'Sub-rack (Reusable instrument)', aliases: ['sub-rack', 'subrack'],
      plain: 'A saved mini-instrument made of several connected modules bundled together. You can drop fresh copies of it into any future project without rewiring the inside.',
      hear: 'y01', related: ['patch', 'macro']
    },
    {
      id: 'macro', title: 'Pinned control (Macro)', aliases: ['macro', 'macros', 'pin', 'pinned'],
      plain: 'A shortcut dial pinned to the top strip of the studio so you can tweak your favorite controls from one place without scrolling around the rack.',
      hear: 'y31', related: ['subrack']
    },
    {
      id: 'pitch', title: 'Pitch', aliases: ['pitch', 'pitches', 'frequency', 'frequencies'],
      plain: 'How high or low a musical note sounds. In OpenSynthRack, pitch cables tell sound makers which note to play — separate from when the note turns on and off.',
      hear: 'y17', related: ['octave', 'semitone', 'hz']
    },
    {
      id: 'octave', title: 'Octave', aliases: ['octave', 'octaves', 'one volt per octave', '1 V/oct'],
      plain: 'The jump from one note to the next higher or lower note with the same letter name (like low C to middle C), where the sound vibrates twice as fast. Adding 1.0 on a pitch cable moves up one full octave.',
      hear: 'y01', related: ['semitone', 'pitch']
    },
    {
      id: 'semitone', title: 'Semitone (st)', aliases: ['semitone', 'semitones'],
      plain: 'The smallest step between two neighboring keys on a piano (including black keys). Twelve semitones make one full octave.',
      hear: 'y14', related: ['octave', 'transpose', 'scale']
    },
    {
      id: 'transpose', title: 'Transpose', aliases: ['transpose', 'transposes', 'transposing', 'transposition'],
      plain: 'Shifting an entire melody or chord up or down by the same musical distance so it keeps its shape but plays in a higher or lower key.',
      hear: 'y21', related: ['semitone', 'octave', 'root']
    },
    {
      id: 'scale', title: 'Scale & Key', aliases: ['scale', 'scales', 'pentatonic', 'chromatic'],
      plain: 'A chosen family of notes that sound good together (like Major for bright/happy, Minor for moody, or Pentatonic where almost any combination sounds pleasant).',
      hear: 'y27', related: ['quantizer', 'root', 'semitone']
    },
    {
      id: 'root', title: 'Root note', aliases: ['root', 'root note'],
      plain: 'The "home base" anchor note of a chord or scale. Everything else in the chord or scale is measured upward from this starting note.',
      hear: 'y06', related: ['scale', 'chord', 'transpose']
    },
    {
      id: 'chord', title: 'Chord & Voicing', aliases: ['voicing', 'voicings', 'chord', 'chords'],
      plain: 'Several notes played at the same time to create a mood. "Voicing" is the exact recipe of which notes are stacked together — for example, Minor 9 feels misty and moody, while Major 9 feels warm and sunlit.',
      hear: 'y06', related: ['root', 'scale']
    },
    {
      id: 'bpm', title: 'Tempo (BPM)', aliases: ['BPM', 'tempo'],
      plain: 'Beats Per Minute — how fast the music marches. 65 BPM is a slow, relaxed walk; 120 BPM is an energetic dance beat.',
      hear: 'y16', related: ['clock', 'bar', 'swing']
    },
    {
      id: 'bar', title: 'Bar (Measure)', aliases: ['bar', 'bars', 'downbeat'],
      plain: 'A repeating group of four beats ("1, 2, 3, 4"). The "downbeat" is beat 1 — the strong anchor beat where a new musical phrase usually begins.',
      hear: 'y16', related: ['bpm', 'clock', 'arrange']
    },
    {
      id: 'swing', title: 'Swing', aliases: ['swing', 'swung'],
      plain: 'Pushing every second beat slightly late so a stiff robotic march turns into a relaxed, bouncy groove.',
      hear: 'y16', related: ['bpm', 'clock']
    },
    {
      id: 'rest', title: 'Rest', aliases: ['rest', 'rests'],
      plain: 'An intentional pause in a pattern where no new note plays, giving the music breathing room.',
      hear: 'y17', related: ['sequencer', 'accent']
    },
    {
      id: 'accent', title: 'Accent & Velocity', aliases: ['accent', 'accents', 'velocity'],
      plain: 'How hard a note or drum is struck. Higher velocity/accent makes a hit louder and often brighter; lower values create soft "ghost notes" in the background.',
      hear: 'y10', related: ['rest', 'sequencer']
    },
    {
      id: 'oscillator', title: 'Oscillator (VCO)', aliases: ['oscillator', 'oscillators', 'VCO'],
      plain: 'A continuous sound maker that hums a steady musical tone forever until you shape it with a volume box (VCA) or filter. Think of it as the raw vibrating string or reed.',
      hear: 'y01', related: ['waveform', 'overtone', 'vca']
    },
    {
      id: 'waveform', title: 'Waveform (Wave shape)', aliases: ['waveform', 'waveforms', 'wave shape', 'sine', 'triangle', 'saw', 'pulse width'],
      plain: 'The shape of a sound’s vibration, which gives it its basic personality: Sine is smooth and pure, Triangle is soft and hollow, Saw is bright and buzzy, and Pulse sounds reedy or nasal.',
      hear: 'y01', related: ['oscillator', 'overtone', 'filter']
    },
    {
      id: 'overtone', title: 'Overtones (Harmonics)', aliases: ['overtone', 'overtones', 'harmonic', 'harmonics', 'partial', 'partials', 'sidebands'],
      plain: 'The extra, higher ringing tones hidden inside almost every real instrument sound. Smooth flutes have very few overtones; buzzy brass, bowed strings, and bells have lots of them.',
      hear: 'y02', related: ['waveform', 'filter', 'fm']
    },
    {
      id: 'fm', title: 'FM (Frequency Modulation)', aliases: ['FM', 'frequency modulation', 'modulator', 'index'],
      plain: 'Using one fast tone to wiggle the pitch of a second tone hundreds of times per second. Gentle amounts make warm electric-piano tones; strong amounts make shimmering bells and metallic clangs.',
      hear: 'y02', related: ['overtone', 'oscillator']
    },
    {
      id: 'wavetable', title: 'Wavetable', aliases: ['wavetable'],
      plain: 'A flipbook of different sound shapes you can smoothly glide through. Turning Scan morphs the tone from smooth to hollow to bright to bell-like without changing the note.',
      hear: 'y03', related: ['waveform', 'oscillator']
    },
    {
      id: 'supersaw', title: 'Supersaw', aliases: ['supersaw', 'detune', 'detuned', 'detuning'],
      plain: 'Seven slightly out-of-tune buzzy oscillators stacked together so they shimmer and breathe like a big orchestra of strings instead of a single thin buzz.',
      hear: 'y04', related: ['oscillator', 'chorus']
    },
    {
      id: 'pluck', title: 'Plucked string', aliases: ['plucked string', 'Karplus-Strong'],
      plain: 'A computer model of a real guitar or harp string: a short burst of noise bounces inside a tiny echo loop until it settles into a natural, decaying musical pluck.',
      hear: 'y05', related: ['comb', 'envelope']
    },
    {
      id: 'sampler', title: 'Sampler', aliases: ['sampler', 'sample', 'samples', 'slice', 'one shot'],
      plain: 'A digital tape player that plays back a recorded sound whenever it gets a gate. You can speed it up or slow it down to play melodies, loop it, or flip it backward.',
      hear: 'y08', related: ['granular', 'gate']
    },
    {
      id: 'granular', title: 'Granular cloud', aliases: ['granular', 'grain', 'grains'],
      plain: 'Chops a sound into dozens of tiny overlapping slivers ("grains") and layers them into a floating, misty cloud — turning even a single bell chime into an endless ambient wash.',
      hear: 'y09', related: ['sampler', 'reverb']
    },
    {
      id: 'noise', title: 'Noise', aliases: ['noise', 'white noise'],
      plain: 'Unpitched static — like ocean surf, wind, or radio hiss. Great for snare drum snaps, breathy wind sweeps, or adding texture.',
      hear: 'y07', related: ['filter', 'envelope']
    },
    {
      id: 'clock', title: 'Clock', aliases: ['clock', 'clock pulse', 'division'],
      plain: 'The drummer counting "1, 2, 3, 4" for the whole rack. It sends steady pulses that tell sequencers and rhythm boxes when to take their next step.',
      hear: 'y16', related: ['bpm', 'divider', 'sequencer']
    },
    {
      id: 'sequencer', title: 'Step sequencer', aliases: ['step sequencer', 'sequencer', 'note row'],
      plain: 'A row of up to 16 slots that steps forward one slot on each clock pulse. Each slot holds a note (or a silent rest), plus how likely it is to play and how loud it hits.',
      hear: 'y17', related: ['clock', 'rest', 'accent']
    },
    {
      id: 'euclidean', title: 'Euclidean rhythm', aliases: ['Euclidean', 'Euclidean rhythm'],
      plain: 'Automatically spaces a chosen number of drum hits as evenly as possible around a loop — an instant way to make natural, world-music-style grooves without programming every step.',
      hear: 'y18', related: ['clock', 'sequencer']
    },
    {
      id: 'divider', title: 'Clock divider', aliases: ['clock divider', 'divisor'],
      plain: 'Slows a clock down by letting only every Nth pulse through (for example, 1 out of every 4 pulses). Handy for making slow bass or chord changes stay locked to a fast beat.',
      hear: 'y19', related: ['clock', 'bar']
    },
    {
      id: 'probability', title: 'Probability & Density', aliases: ['probability', 'density'],
      plain: 'Controlled randomness that keeps a loop from feeling stale. Density scales the chance that notes or drum hits play, letting a pattern smoothly thin out or fill in.',
      hear: 'y20', related: ['arrange', 'sequencer']
    },
    {
      id: 'arrange', title: 'Scene arranger', aliases: ['scene arranger', 'arranger', 'arrangement', 'transition weights'],
      plain: 'A song-structure conductor that moves through sections (like Calm, Build, Peak) after a set number of bars, smoothly shifting volume, density, brightness, and key as it goes.',
      hear: 'y21', related: ['bar', 'probability', 'transpose']
    },
    {
      id: 'filter', title: 'Filter (VCF)', aliases: ['filter', 'low-pass', 'high-pass', 'band-pass', 'notch', 'VCF'],
      plain: 'A tone sculptor that removes some frequencies and keeps others. Low-pass takes away harsh brightness (like listening through a wall); high-pass trims mud; band-pass keeps only a middle slice.',
      hear: 'y31', related: ['cutoff', 'resonance', 'overtone']
    },
    {
      id: 'cutoff', title: 'Cutoff', aliases: ['cutoff', 'cutoff frequency'],
      plain: 'The boundary point where a filter starts rolling off sound. Turning Cutoff down makes a bright, buzzy sound warm and muffled; turning it up opens the sparkle back up.',
      hear: 'y31', related: ['filter', 'resonance']
    },
    {
      id: 'resonance', title: 'Resonance (Q)', aliases: ['resonance', 'resonant', 'Q'],
      plain: 'A spotlight boost right at the filter’s cutoff edge. Low Q sounds smooth and natural; high Q adds a vocal, whistling, or rubbery peak as the cutoff moves.',
      hear: 'y31', related: ['filter', 'cutoff']
    },
    {
      id: 'envelope', title: 'Envelope (ADSR)', aliases: ['ADSR', 'envelope', 'attack', 'decay', 'sustain', 'release'],
      plain: 'Draws the volume or brightness shape of a single note over time: Attack (how fast it fades in), Decay (how fast it settles), Sustain (level while held), and Release (how long it fades after letting go).',
      hear: 'y26', related: ['gate', 'vca', 'cv']
    },
    {
      id: 'vca', title: 'VCA (Amplifier)', aliases: ['VCA', 'amplifier', 'bias'],
      plain: 'A volume faucet controlled by a CV cable. Because oscillators hum continuously, patching an envelope into a VCA opens the faucet for each note and closes it during rests.',
      hear: 'y29', related: ['envelope', 'oscillator', 'cv']
    },
    {
      id: 'lfo', title: 'LFO (Low-Frequency Oscillator)', aliases: ['LFO', 'long cycle LFO', 'vibrato'],
      plain: 'A slow, silent wave that rises and falls smoothly to wiggle another knob automatically — from gentle breathing over minutes to fast pulsing shimmer.',
      hear: 'y23', related: ['cv', 'chaos', 'attenuverter']
    },
    {
      id: 'hold', title: 'Sample and hold', aliases: ['sample and hold', 'sample & hold'],
      plain: 'Takes a snapshot of a changing signal (or picks a fresh random number) each time a clock pulse arrives, holding that value steady until the next pulse — turning smooth motion into stepped notes.',
      hear: 'y22', related: ['slew', 'quantizer', 'clock']
    },
    {
      id: 'slew', title: 'Slew (Glide / Smoothing)', aliases: ['slew', 'glide'],
      plain: 'Rounds off sharp jumps so a control slides smoothly from one value to the next instead of snapping instantly — like sliding your finger up a violin string.',
      hear: 'y22', related: ['hold', 'cv']
    },
    {
      id: 'quantizer', title: 'Scale quantizer', aliases: ['scale quantizer', 'quantizer', 'quantizes'],
      plain: 'Auto-tune for control signals: takes any wandering or random pitch signal and snaps it onto the nearest in-key note of your chosen musical scale.',
      hear: 'y27', related: ['scale', 'hold', 'pitch']
    },
    {
      id: 'attenuverter', title: 'Attenuverter', aliases: ['attenuverter', 'attenuator', 'bipolar', 'offset'],
      plain: 'A control-signal dimmer switch that can shrink a movement, flip it upside down (so a rise becomes a fall), or nudge its center up and down with Offset.',
      hear: 'y30', related: ['cv', 'lfo']
    },
    {
      id: 'switch', title: 'Sequential switch', aliases: ['sequential switch'],
      plain: 'A railroad track switcher for control signals: on each clock pulse, it steps to the next input (A, B, C, D) so different melodies or patterns can take turns.',
      hear: 'y28', related: ['clock', 'cv']
    },
    {
      id: 'chaos', title: 'Chaotic motion', aliases: ['chaotic motion', 'Lorenz', 'chaos'],
      plain: 'Three naturally linked wandering signals that never quite repeat themselves — great for organic, living motion that feels less mechanical than a regular LFO.',
      hear: 'y25', related: ['lfo', 'cv']
    },
    {
      id: 'drive', title: 'Overdrive & Saturation', aliases: ['overdrive', 'saturation', 'saturate', 'clipping', 'soft clipping'],
      plain: 'Pushes a sound gently past its clean ceiling so its peaks round off, adding warm guitar-amp grit and extra overtones.',
      hear: 'y32', related: ['fuzz', 'tape', 'overtone']
    },
    {
      id: 'fuzz', title: 'Fuzz', aliases: ['fuzz'],
      plain: 'Extreme vintage guitar-pedal distortion that squashes and roughens a sound into a thick, buzzing snarl.',
      hear: 'y33', related: ['drive', 'wavefolder']
    },
    {
      id: 'wavefolder', title: 'Wavefolder', aliases: ['wavefolder', 'wavefolding', 'fold'],
      plain: 'Instead of chopping off loud wave peaks like distortion does, a wavefolder bends them back inward — turning even a plain smooth sine wave into complex, animated synth tones.',
      hear: 'y34', related: ['drive', 'overtone']
    },
    {
      id: 'ring', title: 'Ring modulator', aliases: ['ring modulator', 'ring modulation'],
      plain: 'Multiplies two sounds together to create eerie, metallic, bell-like, or sci-fi robot harmonics that weren’t in either original sound.',
      hear: 'y35', related: ['fm', 'overtone']
    },
    {
      id: 'crush', title: 'Bit crusher', aliases: ['bit crusher', 'quantize the level'],
      plain: 'Deliberately lowers digital resolution to add crunchy, lo-fi, retro video-game grit.',
      hear: 'y36', related: ['drive', 'blend']
    },
    {
      id: 'tape', title: 'Tape (Heat, Wow, Age)', aliases: ['tape', 'wow'],
      plain: 'Mimics old magnetic cassette or reel-to-reel tape: Heat warms the tone, Wow gently wobbles the pitch, and Age softens harsh treble.',
      hear: 'y37', related: ['drive', 'chorus']
    },
    {
      id: 'chorus', title: 'Stereo chorus', aliases: ['stereo chorus', 'chorus'],
      plain: 'Blends in two slightly delayed, gently swaying copies of a sound (one left, one right) so a single thin voice sounds wide and lush.',
      hear: 'y38', related: ['stereo', 'supersaw']
    },
    {
      id: 'phaser', title: 'Phaser', aliases: ['phaser', 'phase shift', 'phase shifts', 'phase-shifting'],
      plain: 'Sweeps hollow notches up and down through a sound, creating a classic swirling, spacey swoosh.',
      hear: 'y39', related: ['filter', 'chorus', 'feedback']
    },
    {
      id: 'comb', title: 'Comb resonator', aliases: ['comb resonator', 'comb', 'resonator'],
      plain: 'A super-short echo tuned to a musical note. Even a puff of plain noise fed into it rings out like a plucked string or metallic tube.',
      hear: 'y40', related: ['pluck', 'echo', 'feedback']
    },
    {
      id: 'echo', title: 'Echo & Delay', aliases: ['echo', 'delay', 'repeats', 'slapback'],
      plain: 'Plays back fading copies of your sound a fraction of a second later — like shouting across a canyon. Bouncing echoes left and right makes a small melody feel spacious.',
      hear: 'y43', related: ['reverb', 'feedback', 'blend']
    },
    {
      id: 'reverb', title: 'Reverb (Hall / Room)', aliases: ['reverb', 'hall', 'diffuse'],
      plain: 'Blends hundreds of tiny blurred reflections together so a dry sound feels like it’s being played inside a real room, stone chamber, or cathedral.',
      hear: 'y43', related: ['echo', 'shimmer']
    },
    {
      id: 'shimmer', title: 'Shimmer reverb', aliases: ['shimmer', 'shimmer reverb'],
      plain: 'A glowing ambient reverb that gently lifts its fading echoes up by an octave, creating an angelic, choir-like tail behind sparse notes.',
      hear: 'y44', related: ['reverb', 'octave']
    },
    {
      id: 'freeze', title: 'Spectral freeze', aliases: ['spectral freeze', 'freeze'],
      plain: 'Catches whatever frequencies are playing at that instant and holds them suspended in midair like an endless, dreamy pad until you let go.',
      hear: 'y41', related: ['granular', 'reverb']
    },
    {
      id: 'mixer', title: 'Mixer', aliases: ['mixer'],
      plain: 'Combines up to four separate audio cables into one shared stream, with an individual volume knob for each sound.',
      hear: 'y42', related: ['vca', 'stereo']
    },
    {
      id: 'stereo', title: 'Stereo & Mono', aliases: ['stereo', 'mono', 'width'],
      plain: 'Mono sends the exact same sound to every speaker; Stereo sends slightly different left and right channels so music feels wide and three-dimensional.',
      hear: 'y45', related: ['pan', 'binaural']
    },
    {
      id: 'pan', title: 'Spatial Pan', aliases: ['spatial pan', 'pan', 'panner', 'panning'],
      plain: 'Places a single sound anywhere around the room — left, right, front, back, close up, or far away.',
      hear: 'y46', related: ['stereo', 'binaural', 'lfe']
    },
    {
      id: 'binaural', title: 'Binaural (Headphones)', aliases: ['binaural'],
      plain: 'Uses tiny timing and brightness differences between your left and right ears to help sounds feel positioned around your head on headphones.',
      hear: 'y46', related: ['pan', 'stereo']
    },
    {
      id: 'lfe', title: 'Subwoofer (LFE)', aliases: ['subwoofer', 'LFE'],
      plain: 'A dedicated speaker channel for deep, low bass rumble on 2.1, 5.1, or 7.1 speaker systems.',
      hear: 'y47', related: ['pan', 'stereo']
    },
    {
      id: 'hz', title: 'Hz (Hertz)', aliases: ['Hz', 'kHz'],
      plain: 'Cycles per second. For audio pitches, higher Hz means a higher note (440 Hz is musical A). For slow LFO waves, 0.5 Hz means one slow cycle every two seconds.',
      hear: 'y23', related: ['pitch', 'lfo']
    },
    {
      id: 'db', title: 'dB (Decibels)', aliases: ['dB', 'dBFS'],
      plain: 'How audio loudness is measured. Adding +6 dB roughly doubles volume; subtracting −6 dB cuts it roughly in half.',
      hear: 'y32', related: ['vca', 'mixer']
    },
    {
      id: 'dropout', title: 'Timed dropout (Rhythm chopper)', aliases: ['dropout', 'dropouts', 'rhythm chopper', 'chopper', 'stutter'],
      plain: 'Rhythmically cutting brief silent gaps or stutters into a steady sound — turning a long drone or reversed bell into a pulsing groove.',
      hear: 'y48', related: ['gate', 'clock', 'sampler']
    },
    {
      id: 'cvmix', title: 'Control blender', aliases: ['control blender', 'CV mixer'],
      plain: 'Blends up to four blue control cables together onto one output, so several automatic movements can steer the same knob at once.',
      hear: 'y49', related: ['cv', 'attenuverter', 'lfo']
    },
    {
      id: 'binaural_beats', title: 'Binaural beats', aliases: ['binaural beat', 'binaural beats'],
      plain: 'Sending two slightly different frequencies to the left and right ears (for example, 4.5 Hz apart). On headphones, your brain perceives a gentle, hypnotic pulsing beat.',
      hear: 'y50', related: ['binaural', 'chord', 'stereo']
    },
    {
      id: 'ladder', title: 'Vintage ladder filter', aliases: ['vintage ladder', 'ladder filter', 'four-stage', '4-pole'],
      plain: 'A steeper, creamier style of low-pass filter inspired by classic analog synthesizers. It warms the tone inside the filter and sings smoothly when Resonance is raised.',
      hear: 'y51', related: ['filter', 'cutoff', 'resonance']
    },
    {
      id: 'tube', title: 'Tube warmth', aliases: ['tube warmth', 'vacuum-tube', 'tube'],
      plain: 'Gentle, glowing analog saturation modeled after glowing audio vacuum tubes — rounding off harsh edges and adding rich warmth without heavy fuzz.',
      hear: 'y52', related: ['drive', 'tape', 'overtone']
    },
    {
      id: 'hysteresis', title: 'State mapping & Hysteresis', aliases: ['state mapper', 'hysteresis', 'game state'],
      plain: 'Translating a live number (like game danger or health) into smooth music changes. Hysteresis adds a tiny buffer around a switch point so music doesn’t flicker on and off rapidly.',
      hear: 'y53', related: ['cv', 'slew', 'gate']
    }
  ];

  const compositionWords=[
    ['music','Music cable','A violet cable carries a whole tune or a timed group of notes. Feed a page into a player, then send Notes to an instrument.','y54',['music','music cable','violet cable']],
    ['phrase','Phrase','A small thought in sound. A motif is a short, recognizable part that can come back in different forms.','y54',['phrase','phrases','motif','motifs','phrasebook']],
    ['polyphony','Polyphony','Several notes sounding together. Try a chord on the piano and wait for its tails to overlap.','y75',['polyphony','polyphonic']],
    ['interval','Interval','The distance between two pitches. A fifth usually spans seven piano keys, counting the black ones and leaving out the first key.','y65',['interval','intervals','fifth']],
    ['inversion','Inversion','A melody rises where the original fell and falls where it rose. Reverse instead changes the order in time.','x60',['inversion','invert','retrograde']],
    ['memory','Musical memory','A small shelf of past tunes that can play again. A page is a complete phrase, including rests.','x62',['musical memory','recall','memory']],
    ['leading','Voice leading','How each individual note travels to the next chord. Small changes can make the parts sound connected.','y68',['voice leading']],
    ['cadence','Cadence','An ending gesture that can feel final or sound like a question waiting for an answer.','y71',['cadence','suspended']],
    ['dissonance','Dissonance','The feeling of notes rubbing against one another. Their context and your ear both matter.','y70',['dissonance','tension','friction']],
    ['movement','Movement','One stretch of a piece with its own moods, rules and possible destinations.','x66',['movement','movements','conductor']],
    ['mode','Mode','A choice of steps above a home note. The same tune can sound brighter or more mysterious when the allowed steps change.','y66',['Dorian','Phrygian','Lydian','Locrian','Mixolydian','whole tone','mode']],
    ['microtone','Microtone','A pitch between ordinary piano keys. Try a fractional note number. One hundred cents span one semitone.','y66',['microtone','microtonal','cents','semitones']],
    ['formant','Formant','A band of pitches emphasized by the shape of a mouth or instrument. Moving it changes the vowel you hear.','y78',['formant','formants']],
    ['sympathy','Sympathetic strings','Strings that start singing because a sound nearby matches a pitch they like to play.','y81',['sympathetic strings']],
    ['modalbody','Modal resonator','A collection of ringing tones excited by an incoming sound, like tapping a bowl.','y80',['modal resonator','resonant body','excitation']],
    ['function','Function','A small rule that turns incoming numbers into new ones, for example making the tune brighter as danger rises.','y74',['function','formula','dead band']],
    ['bridge','Note bridge','A translator that takes pitch and timing from an older sequencer and puts them on one violet cable.','y73',['note bridge']],
    ['articulation','Articulation','How a note starts and ends. Shorten Hold to leave a gap before the next note.','y55',['articulation','velocity','grace notes']]
  ];
  for(const [id,title,plain,hear,aliases] of compositionWords)raw.push({id,title,plain,hear,aliases,related:[]});
  const entries = Object.freeze(raw.map(e => Object.freeze({ ...e, aliases: Object.freeze(e.aliases.slice()), related: Object.freeze((e.related || []).slice()) })));
  const byId = new Map(entries.map(e => [e.id, e]));
  const aliasPairs = [];
  for (const entry of entries) {
    for (const alias of entry.aliases) aliasPairs.push([alias, entry]);
  }
  aliasPairs.sort((a, b) => b[0].length - a[0].length);

  const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matcher = new RegExp('\\b(' + aliasPairs.map(([a]) => escapeRe(a)).join('|') + ')\\b', 'gi');
  const aliasLookup = new Map(aliasPairs.map(([a, e]) => [a.toLowerCase(), e]));

  function find(query) {
    if (!query) return null;
    const key = String(query).trim().toLowerCase();
    return byId.get(key) || aliasLookup.get(key) || null;
  }

  // Safely decorate plain text into a container, turning the first occurrence
  // of each technical term into an accessible inline glossary button.
  function renderText(text, parent, options = {}) {
    const str = String(text || '');
    const seen = new Set(options.exclude ? [options.exclude] : []);
    matcher.lastIndex = 0;
    let last = 0, match;
    while ((match = matcher.exec(str))) {
      const word = match[0];
      const entry = aliasLookup.get(word.toLowerCase());
      if (!entry || seen.has(entry.id)) continue;
      if (match.index > last) parent.append(document.createTextNode(str.slice(last, match.index)));
      seen.add(entry.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'termLink';
      btn.textContent = word;
      btn.title = entry.title + ' — click for plain-English explanation';
      btn.dataset.term = entry.id;
      btn.onclick = e => {
        e.stopPropagation();
        show(entry.id, options.onBack);
      };
      parent.append(btn);
      last = match.index + word.length;
    }
    if (last < str.length) parent.append(document.createTextNode(str.slice(last)));
    return parent;
  }

  function show(id, onBack) {
    const entry = find(id);
    if (!entry) return;
    const body = popup(entry.title);
    body.append(el('small', '', 'Plain-English Glossary'));
    const p = el('p', '');
    renderText(entry.plain, p, { exclude: entry.id, onBack: () => show(entry.id, onBack) });
    body.append(p);
    const actions = [];
    if (entry.hear && typeof Studies !== 'undefined' && Studies.has(entry.hear)) {
      const demo = Studies.byCode(entry.hear);
      const label = '▶ Hear it (' + entry.hear + ' · ' + demo.project.name.slice(6) + ')';
      const hearBtn = button(label, () => {
        closeDialog();
        askToReplace(() => { Studies.open(entry.hear, true); });
      }, 'primary');
      hearBtn.id = 'glossaryHear';
      actions.push(hearBtn);
    }
    if (typeof onBack === 'function') actions.push(button('← Back', onBack));
    actions.push(button('All words', () => browse(onBack)));
    body.append(row(...actions));
    if (entry.related.length) {
      body.append(el('h3', '', 'Related words'));
      const chips = el('div', 'line');
      for (const relId of entry.related) {
        const rel = byId.get(relId);
        if (!rel) continue;
        chips.append(button(rel.title, () => show(rel.id, () => show(entry.id, onBack)), 'small'));
      }
      body.append(chips);
    }
  }

  function browse(onBack) {
    const body = popup('Plain-English Glossary', true);
    modal.classList.add('examplesDialog');
    const search = el('input');
    search.type = 'search';
    search.id = 'findTerm';
    search.placeholder = 'Look up any audio or synth word…';
    search.setAttribute('aria-label', 'Search glossary');
    const count = el('small', 'matchCount');
    const list = el('div', 'studyList');
    const sorted = [...entries].sort((a, b) => a.title.localeCompare(b.title));

    function render() {
      const q = search.value.toLowerCase().trim();
      list.replaceChildren();
      let shown = 0;
      for (const entry of sorted) {
        const hay = [entry.title, entry.plain, ...entry.aliases].join(' ').toLowerCase();
        if (q && !hay.includes(q)) continue;
        shown++;
        const item = button('', () => show(entry.id, () => browse(onBack)), 'studyRow');
        item.dataset.term = entry.id;
        const info = el('span', 'studySummary');
        info.append(el('strong', '', entry.title), el('span', '', entry.plain));
        item.append(info, el('small', '', entry.hear ? entry.hear : ''));
        list.append(item);
      }
      count.textContent = shown + ' / ' + sorted.length;
      if (!shown) list.append(el('p', '', 'No glossary words match that search.'));
    }

    search.oninput = render;
    const top = row(search, count);
    if (typeof onBack === 'function') top.append(button('← Back', onBack, 'small'));
    body.append(top, el('p', 'mini', 'Click any word to read more or jump straight to a simple sound demo.'), list);
    render();
    if (innerWidth > 800) search.focus();
  }

  return Object.freeze({ entries, find, renderText, show, browse });
})();
