# Getting Started: Glucose Diet Tracker

Hey Kristina! Here is everything you need to get this project running on your laptop and start vibe coding with Claude Code. Total setup time is about 20 minutes if nothing is installed yet, or 5 minutes if you already have Node.js and Claude Code.

## What you are setting up

A personal web app that tracks glucose readings, meals, and insulin, plus pulls AI insights from Claude. You will run it locally on your machine at `http://localhost:3000`.

### What "running locally" means

The app is not live on the internet. It runs on your own laptop, and only your laptop can see it. When you open `http://localhost:3000` in your browser, `localhost` is a special address that means "this computer, right here." Nobody else can visit that URL. It is not public.

A few practical things that follow from this:

- **You have to be running the app for it to work.** The app only exists while the `npm run dev` command is active in your terminal. Close the terminal or stop the command, and the site at `localhost:3000` goes away. Start it up again, and it comes back.
- **Your data stays on your laptop.** Every glucose reading, meal, and insulin entry you log is saved in a small database file inside the project folder. It is not going to a cloud server. If you delete the project folder, the data goes with it.
- **If you want other people to use it, that is a separate project.** "Deploying" an app (making it live on the internet so anyone can visit) is a different step. You do not need to worry about it for now. Running locally is how most development happens; you build and test on your machine, then deploy once it is ready.

## How to read this guide

Any time you see a little box with text inside that looks like this:

```
this is a command
```

that is something you copy and paste into your terminal, then hit Enter to run. If a box has multiple lines, paste the whole thing in and hit Enter. If a line starts with `#`, that is a comment explaining what the line below does, and it is safe to paste in with the rest.

Inline code like `node -v` (same monospace font but without the box) is also something you type into the terminal.

That is the whole convention. On to setup.

## Prerequisites

### Opening the Terminal

You will be living in the Terminal app for the next 20 minutes. To open it: press **Cmd+Space** to open Spotlight, type `terminal`, and hit Enter. A window with a blinking cursor pops up. That is where every command in this guide goes.

To paste into the Terminal, use **Cmd+V** like anywhere else on your Mac. To run what you just pasted, hit Enter.

### Install these two things

You need two things installed before you touch the project:

1. **Node.js** (version 20 or newer, installed via nvm). In your Terminal, copy-paste this block in, line by line. It installs nvm (a Node version manager), then uses it to install Node 24:
   ```
   # Download and install nvm:
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.4/install.sh | bash

   # in lieu of restarting the shell
   \. "$HOME/.nvm/nvm.sh"

   # Download and install Node.js:
   nvm install 24

   # Verify the Node.js version:
   node -v # Should print "v24.15.0".

   # Verify npm version:
   npm -v # Should print "11.12.1".
   ```
   If `node -v` and `npm -v` both print version numbers, you are good.

2. **Claude Code**. This is the coding agent you will use. Install it with this one command in your terminal:
   ```
   npm install -g @anthropic-ai/claude-code
   ```

That is it for required prerequisites. You do **not** need an Anthropic API key to run this MVP. The API key is only used for the app's AI features (the dietary insights and the glucose-monitor screenshot import). You can skip it entirely for now and just poke around the core tracking features. If you decide later that you want the AI features working, ask Claude Code "how do I set up the Anthropic API key for this project" and it will walk you through it.

To confirm Claude Code installed, run:
```
claude --version
```
It should print a version number.

### Logging into Claude Code

The very first time you run `claude` (which we will do in Step 2), it will prompt you to log in. Since you have a Claude Pro subscription already, pick the "Log in with Claude account" option and it will open your browser so you can sign in. Your Pro subscription covers Claude Code usage, so you do not need to add a credit card or an API key.

## Step 1: Download the project

1. Go to [github.com/thinklikeadesigner/glucose-diet-tracker](https://github.com/thinklikeadesigner/glucose-diet-tracker)
2. Click the green **Code** button
3. Click **Download ZIP**
4. Move the zip to your Desktop and double-click to unzip it
5. You should now have a folder called `glucose-diet-tracker-main` on your Desktop

## Step 2: Open the project in Claude Code

Claude Code runs from your Terminal, pointed at the project folder. Here is the easiest way:

1. Open a fresh Terminal window (Cmd+Space, type `terminal`, Enter)
2. Navigate into the project folder:
   ```
   cd ~/Desktop/glucose-diet-tracker-main
   ```
3. Start Claude Code:
   ```
   claude
   ```

The first time you run `claude`, it will ask you to log in. Pick "Log in with Claude account" and sign in through the browser. You only do this once.

Claude Code is now running inside your project. It can read every file in the folder, write new ones, and run commands for you.

> Tip: If you use VS Code, you can also open the folder there and run `claude` in the built-in terminal. Same result.

## Step 3: Install the Superpowers plugin

Superpowers adds a brainstorming skill (and a handful of other structured workflows) to Claude Code. Instead of jumping straight to code, Claude will ask you clarifying questions first, help you design the feature, then implement it with tests. It makes a huge difference.

Inside your Claude Code session, run these two slash commands one at a time:

```
/plugin marketplace add obra/superpowers-marketplace
```

```
/plugin install superpowers@superpowers-marketplace
```

Quit Claude Code (Ctrl+C twice) and start it again with `claude`. Superpowers is now active.

To verify it worked, tell Claude something like "I want to add a new feature to this project" and watch it kick off a brainstorming session with clarifying questions before writing any code. That is the brainstorming skill activating.

## Step 4: Set up the app

Back in your Claude Code session, you can ask Claude to handle this for you ("please set up this project and run the dev server"), or you can run the commands yourself. Either way, here is what needs to happen:

1. Install the dependencies:
   ```
   npm install
   ```
2. Create your environment file:
   ```
   cp .env.local.example .env.local
   ```
   You can leave the `ANTHROPIC_API_KEY` line blank for now. The app will run fine without it; only the AI insights and screenshot import will be disabled.
3. Run the database migrations:
   ```
   npx prisma migrate dev
   ```
   When it prompts you to "Enter a name for the new migration," type `init` and hit Enter.
4. Start the dev server:
   ```
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser. You should see the app.

## What to try first

- Log a glucose reading and a meal through the dashboard.
- Check out the **History** view to see your entries and the trend chart.
- The **Insights** page and the **Import** screenshot feature need the optional Anthropic API key. Skip them for now, or set the key up later if you want to see them work.

## Coming back to it later

When you close your laptop for the night and want to pick things back up tomorrow, here is the drill:

**To stop the app:** Go to the Terminal window where `npm run dev` is running and press **Ctrl+C**. The command stops, and `localhost:3000` goes dead. You can close the Terminal now.

**To start it back up:** Open a fresh Terminal and run:
```
cd ~/Desktop/glucose-diet-tracker-main
npm run dev
```
Then open `http://localhost:3000` in your browser again. Everything you logged yesterday is still there.

**To get back into Claude Code:** Same thing, just run `claude` from inside the project folder. You will probably want two Terminal windows open: one for `npm run dev` (which needs to stay running) and one for `claude`.

## When you want to build something new

Just tell Claude Code what you want. Because Superpowers is installed, it will:

1. Brainstorm with you and ask clarifying questions
2. Write a plan with small tasks
3. Implement it with tests
4. Show you the changes before committing

No need to memorize slash commands. The skills activate automatically.

## If something breaks

- Port 3000 already in use? Kill whatever is on it, or run `npm run dev -- -p 3001` and use port 3001 instead.
- `prisma migrate dev` fails? Delete the `prisma/dev.db` file if it exists and rerun.
- Anything else? Paste the error into Claude Code and ask it to debug. That is literally what it is for.

Have fun. Text me when you get it running.


## Features

- **Dashboard** — 24hr glucose chart with meal and insulin markers, quick-log buttons
- **Log Glucose** — Manual glucose reading entry (mg/dL)
- **Log Meal** — Meal logging with name, carbs, and glycemic index
- **Log Insulin** — Insulin dose tracking (rapid, long-acting, mixed)
- **Import** — Upload glucose monitor screenshots; Claude vision extracts readings automatically
- **Insights** — AI-generated dietary analysis per meal using Claude
- **History** — Date-filtered view of all data with trend chart and per-meal insight generation
