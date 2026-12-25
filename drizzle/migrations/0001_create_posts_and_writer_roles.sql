-- Roles
CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- The owner's verified address gets writer (admin) access automatically.
CREATE OR REPLACE FUNCTION public.grant_owner_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND lower(NEW.email) = 'osmanjaus@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.grant_owner_role() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_grant_owner_role
AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.grant_owner_role();

-- Posts
CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  section text NOT NULL,
  category text NOT NULL,
  title text NOT NULL,
  dek text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  keywords text[] NOT NULL DEFAULT '{}',
  image_url text,
  image_alt text NOT NULL DEFAULT '',
  image_caption text NOT NULL DEFAULT '',
  featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft',
  published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  author_id uuid,
  CONSTRAINT posts_section_check CHECK (section IN ('stories', 'poetry', 'journal', 'articles')),
  CONSTRAINT posts_status_check CHECK (status IN ('draft', 'published')),
  CONSTRAINT posts_slug_format CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT posts_title_length CHECK (char_length(title) BETWEEN 1 AND 200),
  CONSTRAINT posts_section_slug_key UNIQUE (section, slug)
);
CREATE INDEX posts_public_idx ON public.posts (status, published_at DESC);

GRANT SELECT ON public.posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT ALL ON public.posts TO service_role;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read published posts" ON public.posts FOR SELECT TO anon, authenticated
  USING (status = 'published' AND published_at <= now());
CREATE POLICY "Writers can read all posts" ON public.posts FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Writers can create posts" ON public.posts FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Writers can update posts" ON public.posts FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Writers can delete posts" ON public.posts FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;
CREATE TRIGGER posts_touch_updated_at BEFORE UPDATE ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Image uploads (bucket: article-images) are limited to writers.
CREATE POLICY "Writers can read article images" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'article-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Writers can upload article images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'article-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Writers can update article images" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'article-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Writers can delete article images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'article-images' AND public.has_role(auth.uid(), 'admin'));

-- Existing pieces (moved from the site code into the database).
INSERT INTO public.posts (slug, section, category, title, dek, description, body, keywords, image_url, image_alt, featured, status, published_at, updated_at) VALUES
('how-to-write-better-stories', 'articles', 'craft', 'How to Write Better Stories', 'Tips and techniques for writers.', 'Practical, honest techniques for writing stories that feel alive: start with a wound, write toward a question, cut what you love and read your work aloud.', 'Every writer reaches a point where the words come easily but the story does not. The sentences are clean, the grammar is correct, and yet the page lies flat. Better stories rarely come from better vocabulary. They come from clearer feeling, sharper choices and the courage to leave things out.

## Start with a wound, not a plot

Plot is what happens. Story is why it hurts. Before you outline a single scene, ask what your character wants and what they are afraid of losing. A reader will follow a person who aches long before they follow a clever sequence of events.

## Write toward a question

The strongest stories are built around a question the writer genuinely cannot answer. Can love survive distance? Is forgiveness owed? If you already know the answer, your story becomes a lecture. If you are searching, the reader searches with you.

> Write the sentence that scares you a little. That is usually the one the reader remembers.

## Give every scene a turn

A scene should end in a different place than it began: a hope raised, a secret revealed, a door closed. If nothing has changed by the last line, the scene is still a note to yourself, not yet a part of the story.

## Cut what you love

- Remove the paragraph that explains the feeling you have already shown.
- Trim adjectives that repeat what the noun already says.
- Delete the first page; the story often begins on the second.
- Read the whole draft aloud. Wherever you stumble, the reader will too.

Writing better is mostly rewriting with tenderness and patience. Keep the drafts, keep the faith, and keep returning to the page. The story you are trying to tell is already waiting for you to be brave enough to hear it.', ARRAY['how to write better stories','writing tips','storytelling','creative writing','fiction craft']::text[], '/__l5e/assets-v1/c7bd19ba-59d8-4b0e-9ffd-42629e977d7c/how-to-write-better-stories.jpg', 'A writer''s desk at golden hour with an open notebook, fountain pen and a cup of tea', true, 'published', '2026-11-12T09:00:00+05:00', '2026-11-12T09:00:00+05:00'),
('the-art-of-letting-go', 'articles', 'healing', 'The Art of Letting Go', 'Release, heal, and move forward.', 'Letting go is not forgetting. A gentle guide to releasing what no longer holds you: naming the loss, grieving without hurry and making room for what comes next.', 'We are told to let go as if it were a single motion, like opening a hand. In truth it is slower and stranger than that. Letting go is a practice, repeated on ordinary mornings, until one day you notice the weight is lighter than it was.

## Name what you are holding

You cannot release what you refuse to look at. Write it down plainly: the person, the version of yourself, the future you imagined. Naming a loss does not make it larger. It makes it a size you can carry.

## Grieve without a deadline

Grief does not keep a calendar. Some days you will feel healed; others you will feel the old ache as if it were new. Neither day is failure. Healing is not a straight road; it is a spiral that passes the same places from a little higher each time.

> Letting go is not the end of love. It is love learning a new address.

## Make room, gently

When something leaves, it leaves a space. Resist the urge to fill it at once. Sit in the quiet. Take a walk without a destination. Return to a book you loved before everything changed. Space is where new things find you.

You are allowed to keep the lesson and release the pain. You are allowed to remember fondly and still walk forward. That, in the end, is the art: holding the past with an open hand.', ARRAY['letting go','healing','moving on','emotional healing','self care']::text[], '/__l5e/assets-v1/4c4d027e-9b9c-4cbd-adad-94164563ecd8/the-art-of-letting-go.jpg', 'Open hands releasing a red rose petal into a soft peach sky', true, 'published', '2026-11-11T18:30:00+05:00', '2026-11-11T18:30:00+05:00'),
('a-poem-for-dreamers', 'articles', 'craft', 'A Poem for Dreamers', 'Dream more, write more.', 'A short poem for anyone who still dreams, followed by a note on why dreaming and writing are the same act of courage, and how to protect both.', 'Some articles explain. This one begins with a poem, because some things are understood faster in a line than in a paragraph.

:::verse
Keep a window open in the attic of your chest,
let the night come in with all its lantern light.
The world will ask you, often, to be less —
be more. Be the one who dreams out loud at night.

Write it on the margins, on the backs of bills,
write it where the morning cannot quite erase.
A dream is just a story waiting for its will,
and you, the only one who knows its face.
:::

## Why dreamers should write

Dreaming is private; writing makes it real. The moment a hope becomes a sentence, it gains edges, weight, a place on the page where it can be returned to. Many of the things we accomplish begin as a line scribbled in a notebook and nearly forgotten.

## Protect the small hours

Find twenty minutes that belong only to you, before the world wakes or after it sleeps. Do not edit. Do not judge. Dream on paper. The habit matters more than the masterpiece.', ARRAY['poem for dreamers','dreams','inspirational poem','writing motivation']::text[], '/__l5e/assets-v1/941ff3a7-6852-4acd-9b66-26a467be67b0/a-poem-for-dreamers.jpg', 'An open window at night with a glowing lantern on the sill under the moon', true, 'published', '2026-11-09T20:00:00+05:00', '2026-11-09T20:00:00+05:00'),
('mindset-for-a-meaningful-life', 'articles', 'mindset', 'Mindset for a Meaningful Life', 'Small changes, big impact.', 'Meaning is built in small, daily choices. Five quiet shifts in mindset that make life feel fuller: attention, gratitude, honest rest, kindness and keeping promises to yourself.', 'A meaningful life is rarely found in one dramatic decision. It is assembled, like a mosaic, from small pieces placed with care each day. Here are five quiet shifts that change the picture over time.

## 1. Pay attention on purpose

Meaning lives in noticing: the light on a wall, the tone in a friend''s voice, the moment a stranger is kind. Put the phone face down for one meal a day and simply look.

## 2. Practise specific gratitude

Vague thanks fades quickly. Write down one exact thing each night: not ''my family'', but ''my sister''s laugh at dinner''. Specific gratitude trains the mind to find more of the same.

## 3. Rest without guilt

Rest is not the reward for finishing; it is the fuel for continuing. A tired mind mistakes every obstacle for a wall.

## 4. Be kind when no one is watching

Private kindness shapes character more than public success. Return the trolley. Send the message you have been putting off. Forgive the small thing.

## 5. Keep promises to yourself

Self-trust is built in tiny agreements kept: the walk you said you would take, the page you said you would write. Start small enough that you cannot fail, and let the trust compound.

> You do not need a new life. You need new attention for the one you already have.', ARRAY['meaningful life','mindset','personal growth','gratitude','intentional living']::text[], '/__l5e/assets-v1/1b4cee89-b181-4541-bc2b-cb4eff53eb91/mindset-for-a-meaningful-life.jpg', 'Hands holding a warm cup beside a small plant and an open planner', true, 'published', '2026-11-06T10:00:00+05:00', '2026-11-06T10:00:00+05:00'),
('why-handwritten-letters-still-matter', 'articles', 'culture', 'Why Handwritten Letters Still Matter', 'Ink, patience and the art of being remembered.', 'In an age of instant messages, the handwritten letter survives because it asks for patience and gives permanence. Why ink still carries feeling that screens cannot.', 'A message can be sent in a second and forgotten in the same breath. A letter takes days to arrive and can be kept for decades. That difference is not inefficiency; it is the whole point.

## Ink asks for intention

You cannot delete a sentence in ink without leaving a mark. So you slow down. You think before you write. The result is language with weight, chosen rather than tapped.

## A letter is an object

It can be folded into a book, found years later, read in the handwriting of someone who is no longer near. Letters turn feelings into keepsakes.

> A letter says: I set aside time for you, and here it is, in my own hand.

Write one this week. It does not need to be long. Tell someone what they meant to you on an ordinary Tuesday. You may be giving them something they keep forever.', ARRAY['handwritten letters','letter writing','slow living','writing culture']::text[], '/__l5e/assets-v1/2ca5c364-23a0-436b-8be8-f8858a7d6f35/why-handwritten-letters-still-matter.jpg', 'A bundle of old handwritten letters tied with burgundy ribbon beside a wax seal and fountain pen', false, 'published', '2026-11-03T16:00:00+05:00', '2026-11-03T16:00:00+05:00'),
('the-quiet-power-of-journaling', 'articles', 'healing', 'The Quiet Power of Journaling', 'How a few honest lines a day can change everything.', 'Journaling is a conversation with yourself that never interrupts. How to start, what to write when you have nothing to say, and why it helps the mind heal.', 'A journal is the only listener that never interrupts, never judges and never tires. It holds whatever you bring to it, and in doing so it helps you hear yourself.

## Start smaller than you think

Three sentences are enough. What happened today. How it felt. What you want tomorrow. The goal is not literature; it is honesty.

## When you have nothing to say

- What am I avoiding thinking about?
- What did I notice today that no one else did?
- What would I tell a friend who felt the way I feel?
- What am I grateful for that I did not expect?

Over weeks, the pages become a map. You will see patterns you could not see from inside a single day, and that clarity is its own kind of healing.', ARRAY['journaling','journal prompts','mental clarity','healing through writing']::text[], '/__l5e/assets-v1/d159f42b-0510-45d3-83d3-7e21630293d5/the-quiet-power-of-journaling.jpg', 'An open leather journal on linen sheets with a pencil and dried lavender', false, 'published', '2026-10-29T08:30:00+05:00', '2026-10-29T08:30:00+05:00'),
('when-love-feels-like-a-dream', 'stories', 'love', 'When Love Feels Like a Dream', 'A journey of love and longing.', 'A short story of two strangers, a delayed train and a conversation that felt like a dream — and the question of whether some loves are meant to be lived or remembered.', 'The train was forty minutes late, and Amal had already read the same page of her book three times when he sat down across from her and asked whether the story was any good.

"I wouldn''t know," she said. "I keep starting it over." He laughed, and it was the kind of laugh that made the cold platform feel smaller, warmer, as though someone had drawn a curtain around the two of them.

They talked about books, then about cities, then about the things people only say to strangers because strangers cannot hold them to it. He told her he was moving abroad in a week. She told him she was afraid of staying in one place too long and becoming a person she did not recognise.

> Some people arrive in your life like a dream you are not ready to wake from.

When the train finally came, they sat together. The window fogged with their breath and the city went by in streaks of gold. Neither of them asked for a number. It felt, somehow, like asking would break the spell.

At her stop, he said, "Finish the book." She said, "Only if you tell me how it ends one day." Then the doors closed, and he was a face in a lit window, and then he was a memory.

Years later Amal still keeps the book on her shelf, the corner of page forty-one folded down. She never finished it. Some stories, she has decided, are more beautiful left open — like the door of a dream you can return to whenever the world grows too loud.', ARRAY['love story','short story','romance','longing','Osmanjaus story']::text[], '/__l5e/assets-v1/16d4ed69-d916-47af-9a29-bf66a2f9720a/when-love-feels-like-a-dream.jpg', 'A couple holding hands, silhouetted against a pink dusk sky and city lights', true, 'published', '2026-11-10T21:00:00+05:00', '2026-11-10T21:00:00+05:00'),
('lessons-from-a-lone-soul', 'stories', 'life', 'Lessons from a Lone Soul', 'Finding peace in solitude.', 'An old man who walks the same road every morning teaches a restless young writer that being alone and being lonely are not the same thing.', 'Every morning at six, the old man walked past my window with a cloth bag and a walking stick he never seemed to need. For months I watched him the way you watch weather: without thinking, until one day you realise you have been waiting for it.

I was twenty-four and certain that loneliness was a disease. My friends had moved to brighter cities. My phone was full of other people''s lives. So one morning I followed him.

He walked to the river, sat on the same flat stone, and took from his bag a flask of tea and two cups. When he saw me hovering, he poured the second cup without a word.

> "Alone is a place," he said finally. "Lonely is a feeling. You can learn to live in one without suffering the other."

He told me his wife had died eleven years ago, that his children called on Sundays, that he had learned the names of the birds that came to the river and the order in which they arrived. He did not say he was happy. He said he was at peace, and that peace was quieter than happiness and lasted longer.

I walk to the river most mornings now. Sometimes he is there; sometimes I sit alone on his stone. I have learned the names of three birds. It is not much. But the silence no longer feels like an absence. It feels like room.', ARRAY['solitude','life lessons','short story','peace','inner peace']::text[], '/__l5e/assets-v1/4aabf86a-5eb1-4b01-91f1-fa29f25c1942/lessons-from-a-lone-soul.jpg', 'A lone figure in a red coat walking down a misty, tree-lined road', true, 'published', '2026-11-07T19:00:00+05:00', '2026-11-07T19:00:00+05:00'),
('fragments-of-my-heart', 'stories', 'love', 'Fragments of My Heart', 'Pieces of a restless heart.', 'Told in small fragments — a voice note, a receipt, a borrowed scarf — this story pieces together a love that ended quietly and the heart that keeps every piece.', 'I. A voice note, nineteen seconds long, that I have never deleted. You are laughing at something I cannot remember, and then you say my name as if it were a question you already knew the answer to.

II. A receipt from a café on the corner of a street I no longer walk down. Two coffees, one slice of cake we argued over and then shared.

III. The scarf you lent me in November and never asked for back. It has stopped smelling like you. I keep it anyway.

> A heart does not break all at once. It comes apart in pieces, and keeps every one.

IV. The last message, which said only: I hope you find what you are looking for. I read it a hundred times, looking for a second meaning. There was none. That was the cruelty and the kindness of it.

V. This page. Which is not a letter to you, although it looks like one. It is a list of things I am learning to hold without bleeding. Some days the fragments cut. Some days they simply catch the light.', ARRAY['heartbreak story','love and loss','short fiction','fragments','restless heart']::text[], '/__l5e/assets-v1/7d6aac3a-0bf1-4c66-a903-aa93c01064ce/fragments-of-my-heart.jpg', 'Torn pieces of paper and dried rose petals on burgundy velvet', true, 'published', '2026-11-04T21:30:00+05:00', '2026-11-04T21:30:00+05:00'),
('a-better-tomorrow', 'stories', 'hope', 'A Better Tomorrow', 'Hope in every tomorrow.', 'After the worst year of her life, a nurse on the night shift finds that hope is not a feeling that arrives but a choice she makes, one patient and one sunrise at a time.', 'Zara had worked the night shift for six years, and she had learned that the darkest hour in a hospital is not midnight. It is four in the morning, when the corridors hum and the patients who cannot sleep begin to ask the questions they are afraid to ask in daylight.

That year had taken her father and most of her certainty. She came to work because work was the only thing that still made sense. Hope, she thought, was something other people had.

In bed twelve was a boy of nine who had been there for weeks. Every night he asked her the same thing: "Will tomorrow be better?" Every night she said, "Let''s find out together."

> Hope is not waiting for the light. It is walking toward the window.

One morning, as the first grey light came through the blinds, he was asleep for the first time without pain. Zara stood at the window and watched the city turn gold, and something in her chest, long frozen, began to thaw.

Tomorrow is not promised to be better. But it is promised to be new. And Zara has decided that new is enough to begin with.', ARRAY['hope story','inspirational short story','resilience','better tomorrow']::text[], '/__l5e/assets-v1/a0478c97-ad18-4809-a6b5-f0f91843440e/a-better-tomorrow.jpg', 'Sunrise over a misty field with a small wildflower in the foreground', true, 'published', '2026-11-01T07:00:00+05:00', '2026-11-01T07:00:00+05:00'),
('the-letter-i-never-sent', 'stories', 'love', 'The Letter I Never Sent', 'Some words are kept, not delivered.', 'A short story about an unsent letter found in a drawer twenty years later, and the life it might have changed if only it had been posted.', 'My mother found it while clearing out the old desk: an envelope addressed in my handwriting, stamped, sealed, and never sent. The stamp cost a price no post office has charged in twenty years.

I knew at once whose name it bore. I did not open it in front of her. I waited until night, when the house was quiet and I could be nineteen again in private.

The letter was clumsy and brave. It said everything I had been too afraid to say aloud. It asked a question that, had it been answered, might have changed the shape of two lives.

> The words we do not send still travel. They simply take the long way, through us.

I thought about posting it now. Then I placed it back in the drawer. Not out of fear, this time, but out of tenderness for the boy who wrote it, and for the man he became anyway.', ARRAY['unsent letter','love story','regret','short story']::text[], '/__l5e/assets-v1/2ae0e92c-91df-4e00-9136-705d69faf574/the-letter-i-never-sent.jpg', 'A sealed envelope on a rainy windowsill beside a burgundy candle', false, 'published', '2026-10-27T20:00:00+05:00', '2026-10-27T20:00:00+05:00'),
('for-the-ones-who-dream', 'poetry', 'dreamers', 'For the Ones Who Dream', 'A poem for those who refuse to be small.', 'An original poem by Osmanjaus for dreamers, believers and anyone who has been told their hopes are too large for this world.', ':::verse
To the ones who hum in empty rooms,
who plant their seeds in winter soil,
who keep a candle in the gloom
and call the ache of hoping, toil —

the world will measure you in doubt,
will fold your wings to fit its shelf.
Do not let anyone talk you out
of the large and burning self.

The stars were only dust that dreamed.
The sea was once a single rain.
Whatever you have quietly seemed,
you are allowed to be again.
:::', ARRAY['poem for dreamers','inspirational poetry','hope poem','Osmanjaus poetry']::text[], '/__l5e/assets-v1/c6957ccf-f81c-4656-8398-6fdb7e29baec/for-the-ones-who-dream.jpg', 'A paper boat on still water under a starry twilight sky', false, 'published', '2026-11-08T22:00:00+05:00', '2026-11-08T22:00:00+05:00'),
('what-the-rain-remembers', 'poetry', 'quiet', 'What the Rain Remembers', 'Short, still and honest.', 'A quiet poem about memory, rain on old rooftops and the voices that return when the world goes soft.', ':::verse
The rain remembers every roof it touched,
the tin above my grandmother''s kitchen,
the slate of a school I left too soon.

It comes back softly, the way she did,
knocking twice before it enters,
sitting with me until the tea goes cold.

I do not ask it to stay.
I only leave the window open
so it knows the way.
:::', ARRAY['rain poem','quiet poetry','memory poem','short poem']::text[], '/__l5e/assets-v1/ff2d99df-25d3-4d90-8fb4-2703d561150e/what-the-rain-remembers.jpg', 'A burgundy umbrella on a rain-soaked cobblestone street at night', false, 'published', '2026-11-02T18:00:00+05:00', '2026-11-02T18:00:00+05:00'),
('unsent', 'poetry', 'love', 'Unsent', 'Verses for the heart.', 'A love poem about the messages typed at midnight and deleted at dawn, and the feelings that deserve more than silence.', ':::verse
I wrote you seven times last night
and seven times I let it go —
the cursor blinking like a heart
that wants to speak and does not know.

Some feelings deserve more than silence,
more than a draft, a held breath, a sigh.
So here it is, at last, in ink:
I loved you. I still do. Goodbye.
:::', ARRAY['love poem','unsent message','heartfelt poetry','romantic poem']::text[], '/__l5e/assets-v1/0b6a64e8-98ed-4d08-a0ad-a6a6e1d093cb/unsent.jpg', 'A crumpled letter and an empty envelope beside an unlit candle', false, 'published', '2026-10-25T23:00:00+05:00', '2026-10-25T23:00:00+05:00'),
('notes-from-a-sleepless-night', 'journal', 'reflections', 'Notes from a Sleepless Night', 'Thoughts that only arrive after midnight.', 'A journal entry written between two and four in the morning, on worry, unfinished drafts and the strange honesty of sleepless hours.', '2:10 a.m. The house is asleep and I am not. The fan ticks. A dog somewhere is arguing with the moon.

I keep thinking about the draft I abandoned in spring. It was not bad. It was simply true in a way that frightened me. Perhaps that is why it keeps me awake: unfinished honesty has a way of knocking.

3:05 a.m. Made tea. Wrote two paragraphs. Deleted one. The other is the first sentence I have liked in weeks.

> The night is not empty. It is only quiet enough to hear what the day drowns out.

3:50 a.m. Note to morning self: be gentle. You did not sleep, but you did write. That counts.', ARRAY['journal entry','insomnia','late night thoughts','writer''s journal']::text[], '/__l5e/assets-v1/4087d46b-619f-4b79-a4c9-61a52954114e/notes-from-a-sleepless-night.jpg', 'A bedside table at night with a lamp, open notebook, glasses and tea', false, 'published', '2026-11-11T02:40:00+05:00', '2026-11-11T02:40:00+05:00'),
('on-starting-again', 'journal', 'reflections', 'On Starting Again', 'Beginnings are braver the second time.', 'A journal reflection on returning to writing after a long silence, and why the second beginning takes more courage than the first.', 'It has been four months since I wrote anything I would show another person. I told myself I was resting. Some of that was true.

The first beginning is easy because you do not know how hard it will be. The second is braver, because you do. You know the blank page, the doubt, the drafts that go nowhere. You begin anyway.

So this is me, beginning anyway. One page. Then another. Osmanjaus was always meant to be a place for words that heal, and I suppose the first person they need to heal is the one writing them.', ARRAY['starting again','new beginnings','writing journal','creative block']::text[], '/__l5e/assets-v1/73bc082e-c320-411e-be6c-2317bd7e4bc1/on-starting-again.jpg', 'A blank notebook, a pencil and a small sprouting plant on a sunlit desk', false, 'published', '2026-10-30T09:15:00+05:00', '2026-10-30T09:15:00+05:00')
ON CONFLICT (section, slug) DO NOTHING;