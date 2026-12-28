---
title: AI customer service and the cost of closing a case too soon
subtitle: A phone that rings behind a blank screen shows what it takes to turn a good answer into a lasting fix.
description: How can AI customer service distinguish a closed chat from a genuine fix? Follow a repair case and test the impact on staffing, cost and customer effort.
updated: 2026-12-28
imageAlt: A headset hangs on a stand to the right of a monitor showing a customer support conversation.
author: Leon Xia
seoTitle: AI customer service and the cost of closing a case too soon
ogTitle: The chat is over. Is the customer’s problem solved?
ogDescription: A ringing phone, a blank screen and a costly assumption about the customers who never come back. How to design AI support around a verified result.
---

A person in the United States received a demand for a debt they said they did not owe. They tried to telephone the company. The system asked for account details. They tried the online chat. It kept directing them to log in. The very fact they needed the company to understand was that they had no account.[^1]

We know this much from a complaint filed in 2020 and later published by the US Consumer Financial Protection Bureau. We do not know whether the debt was valid or what eventually happened. Even so, the complaint raises a question for anyone designing the service. Who could take responsibility for the dispute before the person holding the letter had proved they were a customer?

A better language model could have made the request to log in sound more considerate. A better service would have offered a safe route for a non-customer to lodge a dispute, without disclosing anybody else’s account details. Someone with the authority to investigate would then have owed the caller a response.

**The most valuable thing an AI support system can remember is what the organisation still owes the person who contacted it.** That obligation can outlast a conversation, a shift, a repair appointment and sometimes the relationship with the customer. It should determine what the system asks, what it may do and when the business can count a problem as solved.

## Executive summary

In building regional technical support operations and the channels through which customers reached them, I learnt to look closely at the moment a case changed hands. A surprising amount of the value of a good investigation can disappear there. Someone has already ruled out a cause, obtained permission or promised a call. The next person sees a transcript and has to work out which parts of it still matter.

I would start an AI investment at that handover. Give advisers and automated workers the same authorised evidence. Keep the customer’s objective in view across channels and make sure the receiving team accepts responsibility for the decision still to be made. Then give the system narrow powers to act where the result can be checked independently. Even customers who ask for a person straight away stand to benefit.

The commercial test is the cost of resolving a distinct problem to an agreed standard. Count the customer who gave up. In the [illustrative model](/insights/ai-customer-service#model), suppose fewer customers come back after the system wrongly closes their cases. Repeat contact falls. If the centre cuts staffing to match the lighter workload, each verified fix costs less. Keep the same people on the rota and each fix costs more. Either way, the centre leaves 1,872 more problems unsolved each month. The AI is just as accurate as before.

## Whose time did the business save?

Consider the adviser who eventually takes a call like the one about the debt. The caller has already spent time satisfying the demands of two channels. A hurried question about the account number will sound like a refusal to listen. Yet the adviser needs enough information to find the notice and must be careful about what can be disclosed. Meanwhile, a different customer in a live chat has just supplied a diagnostic file. A third is waiting for a promised answer from another department.

On this imaginary shift, the hard part is keeping several unfinished lines of enquiry separate while adjusting to the person on each one. A customer who is terse may be typing on a borrowed phone. An angry customer may have spotted a genuine fault. An adviser who has just been abused still has to recognise a quiet reference to a deadline in the next conversation.

The costs extend beyond the shift. In 1,189 daily surveys from 149 call-centre employees, Mo Wang and colleagues found that on days when people experienced more mistreatment than usual they dwelt on it more that evening. That association was weaker where staff felt better supported by their organisation. The more people dwelt on it in the evening, the worse their mood tended to be the next morning. These were self-reports, with no basis for diagnosing illness or calculating the effect of a particular intervention.[^2]

There is a physical dimension too. In a year-long randomised trial involving 182 operators at one healthcare company, adding a broad forearm support to workstations reduced the estimated hazard of new neck or shoulder disorders. The confidence interval was wide. All participants received ergonomics training.[^3] A manager buying software to save keystrokes still has a workplace to design.

When an experienced adviser leaves, the team can lose the ability to recognise some faults from an imperfect description. Someone else must spend time coaching the replacement, often the same person needed for difficult escalations. If the rota allows no time for either responsibility, the queue absorbs the difference. Adding seats entails hiring, induction, quality review and supervision. The cost of the next shift depends on the mix of work that arrives during it.

Lawrence Brown and colleagues found a striking example in more than 1.2 million calls to an Israeli bank in 1999. In their November and December weekday analysis, ordinary banking calls had two peaks. Internet support reached its peak after 10 pm. The hours belong to a particular bank and tariff regime. The lesson for a modern service planner is to plot demand by skill before deciding which hours can lose cover.[^4]

![Advisers took fewer calls as waiting hours rose](exhibits/exhibit-01.svg)

_Exhibit 1. HMRC advisers spent 0.3 million fewer hours handling calls. Customers spent 3.8 million more hours waiting._

The UK National Audit Office found that HM Revenue & Customs advisers answered 22 per cent fewer calls in 2022–23 than in 2019–20. Average handling time rose from 11 minutes 24 seconds to 13 minutes 48 seconds. Total handling hours fell by just 6 per cent. Over the same period, customers’ combined time waiting to speak to somebody rose from 3.2 million hours to 7 million.[^5]

Several things changed during those years. The audit cannot tell us how much of the increase came from a harder mix of calls, changes in productivity or customers chasing progress. It certainly cannot tell us what AI would have done. It does show why I would put two clocks in front of a chief executive. One records paid time spent on the problem. The other starts when the customer first seeks help and continues through queues, transfers and promises to call back. An investment can look excellent on the first clock while making the second run for days.

## A phone that rings in the dark

‘My phone won’t turn on.’

A simple keyword search might retrieve exactly the right article. A generative system could pick out the relevant paragraphs and explain them in the customer’s language. Both are useful if the customer needs the instructions. Now suppose the next message reads, ‘It’s been on charge. When my sister called, it rang.’

There is a question worth more than a page of instructions. **Did the handset itself ring, or did your sister hear a ringing tone at her end?**

In this hypothetical case, the customer heard the handset ring on the desk. That makes a completely flat battery unlikely at the time of the call. The screen may be the trouble. Nobody yet knows which component, if any, needs replacing. In a different case, a faulty charging accessory, a software fault or damage after a fall could lead to much the same opening description.

![A transfer can preserve the investigation](exhibits/exhibit-02.svg)

_Exhibit 2. An article-first route can repeat work. The alternative carries the decisive observation into the repair case._

There is a temptation to tell a tidy history in which yesterday’s bots searched for keywords and today’s agents perform actions. Real systems have overlapped for years. The CFPB describes menus, rule-based exchanges and more flexible language systems.[^1] In 2017 an Amazon Connect demonstration let callers name their favourite code editor and recorded their votes in a database. In 2023 the supplier described generative suggestions for advisers. In 2025 it documented a common way for both customer-facing and staff-facing agents to use external tools. Those releases establish what was technically available. They say little about how well any problem was handled.[^6]

For an operating decision, five roles are worth distinguishing. **Automated answers** supply a rule or explanation. An **adviser assistant** proposes words or checks for a person to consider. A **context-aware agent** can keep track of a particular enquiry, identify a missing fact and choose what to investigate next. An **AI worker**, as I use the term here, has a standing duty to pursue a defined outcome, limited authority to act and a way to account for unfinished work. A **human expert** can question the diagnosis, reconcile exceptional circumstances and take responsibility for decisions within a professional remit.

These are assignments. A single service might use the same underlying model for several of them. There is no reason to give a drafting tool permission to arrange a repair simply because the model behind it could run the booking conversation.

### Follow the case beyond the booking

Return to the phone. In this illustration the customer needs to regain access to work messages without losing local photographs. Those two requirements change what counts as a satisfactory solution. Borrowing a handset might help with the first. Erasing the old one could defeat the second.

Establish the model, what happened just before the failure, what has already been tried and whether there is any indication of damage. Safety takes precedence over diagnostic curiosity. Where damage is suspected, stop routine troubleshooting and follow the applicable manufacturer’s safety guidance. For example, Apple advises discontinuing use of a potentially damaged iPhone or battery. Separately, Google’s Pixel guidance directs a user whose phone rings with a blank screen to authorised repair and warns that a manual reset erases data. These examples are specific to the respective devices.[^7]

![A ringing handset changes the next step](exhibits/exhibit-03.svg)

_Exhibit 3. A safety concern interrupts routine checks. A ringing handset with a blank display calls for a different investigation from a silent phone._

Suppose the guidance for this device supports a referral. With permission, the worker checks the service entitlement and available appointments. It explains what the appointment covers, any charge and what remains uncertain about data preservation. The customer chooses a slot and agrees to receive updates by email while the phone is out of use. Only then may a narrowly authorised booking service reserve the slot. A booking reference verifies the reservation. The phone is still unusable.

That distinction matters when setting a target. If the customer came solely to book an appointment, a confirmed reservation may satisfy the request. If the customer came to restore the phone, changing the recorded objective to ‘book an appointment’ halfway through the exchange manufactures a success. Keep the original objective visible. Record any change that the customer agrees to, along with what remains outstanding.

Imagine that the repair desk records a successful display test. The worker emails the customer, as agreed, to ask whether they can now read their work messages and see their photographs. A reply confirming both supports closure, subject to a check for recurrence. If the screen works but the photographs are missing, the case needs a new owner. No reply leaves an evidence gap. The team can now review the opening symptom, the decisive observation and the eventual finding to see whether the support guide needs changing.

The old failure loop is easy to recognise. The bot supplies an article, the customer repeats the symptom, a transfer loses the observation and a person starts the same sequence again. Every participant can meet an individual response target. The business has paid for the investigation twice and left the customer to carry the evidence between them.

## What the organisation knows, and who may change it

One of the least useful instructions to give a new recruit is to read everything. In technical support, the right answer can depend on a product generation, a region, a service agreement and the date a change took effect. An experienced colleague often knows which apparently definitive paragraph became unreliable after a release. That judgement is part of the support organisation’s capital. Leaving it in private conversations makes every absence expensive.

I would ask the knowledge team to account for the advice given on any case. Can it recover the guidance in force when we made the decision, explain why it applied to this customer and find the other cases affected if the advice proves wrong?

Retrieval-augmented generation, or RAG, gives us a useful separation. At the point of answering, a retrieval service selects relevant material from an external collection and the model uses that evidence to compose a response. Updating that collection need not change the model’s weights. The original research by Patrick Lewis and colleagues involved training as well as retrieval and tested language tasks using a Wikipedia index. An enterprise service has to solve a different problem of access, authority and time.[^8]

### Keep the exceptions attached to the rule

Take a fictional change to a repair policy. A new service partner will collect a particular handset at no charge in one region. The policy applies to bookings made from Monday onwards. An existing article says customers pay for collection. A successful ticket from a neighbouring region records a waived fee. On Friday a customer asks whether collection next Tuesday will be free. Which source should the adviser trust?

The first question for the customer is when they intend to book. A reservation made on Friday falls outside the new policy. One made on Monday meets the date condition, even for the same Tuesday collection. The earlier waiver might have been a discretionary settlement. A search engine can match all three documents to the words ‘free collection’. A useful knowledge service keeps the booking condition attached to the offer. If the source omits the effective time zone, the team responsible for the policy has a question to answer before a promise is made.

I would keep three things separate. The **case record** holds what this customer said, what was observed and what happened to them. The **approved collection** contains reusable claims, procedures and exceptions. The **search index** is a replaceable means of finding the approved content. Its ranking carries no authority to change a rule. This distinction builds on the Consortium for Service Innovation’s practice of keeping requester-specific details out of reusable articles and controlling visibility and editing rights separately.[^9]

Product documentation, internal manuals, release notes and policy decisions enter the collection with a named owner. A reviewed ticket may contribute a symptom, a verified test and its outcome after removal of private details. It does not establish a new entitlement. Keep each instruction together with its exclusions, warnings and preconditions. Record product and version, market, language, audience, effective dates, source passage, approval and the revision it supersedes. Tie every translation to the revision it actually reflects.

Filter by organisation, entitlement and audience before presenting candidates to the model. Preserve those restrictions in caches and search results. Combine exact matches for identifiers and error codes with semantic search for the customer’s description. Rank only eligible evidence. Where two eligible policies disagree, apply the precedence established by their owners or stop the disputed part of the answer. Counting how many copies repeat a claim rewards duplication.

![A change can put closed cases back in scope](exhibits/exhibit-04.svg)

_Exhibit 4. New evidence enters review. Approved guidance reaches both teams. A failed outcome triggers a recall and a fresh test._

### Give the documentation team a way to recall bad advice

A maintenance service can do much of the work between spotting a change and putting it in front of an editor. Follow the collection policy through a release.

A signed change notice arrives. The service follows references to the booking guide, translated pages, reply templates and eligibility tests. It also finds a near-duplicate article with no owner. It prepares a proposed amendment showing the source, the altered condition and the affected passages. It flags the unowned article for review. A cluster of customers reporting unexpected charges can start the same enquiry, but the reports stay in a restricted review queue until someone verifies the finding.

The editor checks the proposed change against bookings on either side of the effective date, an excluded model, a different region and an old reservation being amended. A policy owner approves the fee rule. A safety instruction or account recovery procedure needs the relevant specialist. Only the release service may publish the approved version. It builds a fresh index, checks access restrictions and switches traffic only after the tests pass. Neither the support worker nor the model that drafted the change holds publishing rights. Old copies lose their place in current search. They remain available to authorised reviewers reconstructing an earlier decision.

Now suppose the system offers free collection to customers who booked last week. Was the effective date missing from the article? Did retrieval return an obsolete translation? Did the model omit the exception? Did the booking service calculate the wrong amount despite correct advice? Each question goes to a different owner. No amount of work on a reply template will correct a fee calculated by the booking service.

Suspend the affected promise, restore a known safe release where it is still valid, invalidate cached drafts and notify the owners. If the policy itself has changed, reinstating yesterday’s policy could compound the error. Withhold the claim instead. Use the recorded revision and decision history to find outstanding bookings, contact the affected customers through authorised channels and arrange any remedy due. Include already closed cases in that search.

This is where the investment in shared knowledge earns its keep. An improvement reaches the worker handling routine enquiries and the adviser dealing with an exception. A mistake can reach both just as quickly. Measure which eligible passages were retrieved, whether the answer preserved their conditions and what happened to the next set of real bookings. A library that gets better marks on a test set while producing more disputed charges has failed its operational test.

## Put the suggestion where the adviser is typing

For an adviser handling several conversations, a second chat window creates another conversation to manage. The adviser has to decide what to copy, check which customer the answer belongs to, transfer the useful part back and notice if the customer has added something in the meantime. I would put the assistance in the place where the reply is already taking shape.

![Accepting a suggestion leaves the reply unsent](exhibits/exhibit-05.svg)

_Exhibit 5. The grey completion asks who heard the ringing. The adviser may accept, change or dismiss it. A new message cancels the suggestion._

As the adviser types the opening words, the rest of the question appears in grey at the insertion point. Tab accepts the suggestion into the draft. Typing through it dismisses it. The adviser can edit every word. Sending requires a separate, deliberate action. A visible alternative to Tab works with touch and assistive technology, and the adviser can turn completions off without losing access to search.

A small source link opens the applicable passage and a short explanation of the distinction the question would resolve. If the customer has already supplied the answer in an authorised earlier exchange, the adviser should see that observation instead. If the policy is missing, the most valuable suggestion may be a warning against promising a free repair.

Timing is part of accuracy. Bind each suggestion to the active case, the latest message, the draft position and the evidence revision. Discard it when any of those changes. A late completion must never land in the neighbouring customer’s reply. Measure the delay until a useful suggestion appears, including the slowest sessions, and the proportion that arrive after the adviser has moved on. When the service is slow, leave the keyboard alone. Plain text entry, approved search and human routing should keep working.

### What the field evidence can support

Erik Brynjolfsson, Danielle Li and Lindsey Raymond studied the staggered introduction of a chat assistant at an enterprise software company. Their published sample covered 5,172 support agents and just over three million chats. Access to the assistant increased issues recorded as resolved per hour by an estimated 15 per cent on average. The estimated rise in the share of chats resolved was only 1.3 percentage points and was statistically inconclusive in the main specification.[^10]

Even if the share of chats resolved stays much the same, faster work can free an adviser to help somebody else. Among the bottom fifth of advisers ranked by prior skill, the estimated productivity gain was 36 per cent. Some quality measures deteriorated slightly among the most skilled. The authors also found lower attrition among newer staff, although the firm may have been more inclined to give access to people it expected to stay. This was an assisted workflow at one company. It provides no estimate of the performance of an autonomous repair service or of the particular interface proposed here.[^10]

A more recent experiment makes the distinction sharper. In August 2024, Alibaba randomly assigned 647 Taobao service workers to different working arrangements. In the treatment group, staff supervised an AI system for eligible chats and served other customers directly. The researchers analysed 680,676 chats across the baseline and experiment. Only 39,432 were eligible for the automated route. Eligibility does not tell us that AI actually handled a chat.[^11]

![Eligible chats lost ground on customer ratings](exhibits/exhibit-06.svg)

_Exhibit 6. On a five-point scale the estimated change was −0.412 for eligible chats, +0.091 for other chats and +0.055 overall._

In the authors’ 2026 working paper, eligible chats became faster but received lower ratings. Other chats handled by the same group of workers received slightly higher ratings. The pooled estimate concealed the difference. There was no statistically clear change in the main estimates of repeat contact about the same issue within seven days. Only about one chat in six had a rating. These findings are a reason to investigate how attention moves between queues, with appropriate caution about who chose to rate the service.[^11]

I would train newcomers on the judgement that makes advice safe to use. Can they recognise an identity mismatch, find the controlling condition, explain what remains uncertain and stop when a check would put data at risk? Give those who demonstrate those skills a limited range of routine cases. Ask advisers why they accepted a suggestion that turned out to be wrong and what they spotted when they rightly rejected another. A supervisor can coach from the decisions that changed an outcome and pass recurring gaps to the knowledge team. A target for accepting suggestions would make precisely that kind of learning harder.

## The right person to inherit an unfinished case

In a cloud support operation, ‘the service is down’ might refer to a failed production workload, a dashboard that has stopped updating or a user who has lost permission to see either. It helps to know the deployment history. It helps more to know whether a customer transaction is getting through. A healthy infrastructure dashboard cannot settle the latter question.

Consider a hypothetical business whose checkout stopped accepting orders after a release. The worker checks the affected environment and time window with the authorised contact. It reads deployment events, error rates and a permitted synthetic transaction result. Other regions remain healthy. A failed transaction in one region strengthens the case for a regional investigation. The timing still does not prove that the release caused the fault.

If the incident is beyond the worker’s remit, the on-call engineer should receive a question they can act on. ‘Checkout fails in the affected region. The last successful check predates the release. Support has made no production changes. Please decide whether to divert traffic under the incident procedure.’ Attach the evidence, the limits of the checks, the customer’s constraints, the person authorised to approve a change and the next update due. A broad traffic change needs a separate operational decision. The support worker can continue to keep the customer informed.

![A diagnosis alone cannot authorise a change](exhibits/exhibit-07.svg)

_Exhibit 7. Follow a case from reading public advice to a restricted action. The next owner depends on the decision still to be made._

A transfer has two ends. Until the receiving team accepts it, the existing owner remains responsible for the next update. If nobody acknowledges the request within the agreed time, the duty manager must see it. Sending an item to a queue and stopping the clock at that instant rewards a team for moving a problem out of sight.

The same principle applies when a customer asks for a person. Offer a live route or a realistic call-back arrangement straight away. Preserve the case and the original messages, distinguish verified facts from the worker’s inferences, and explain any identity check that has to be repeated. Someone who has already supplied a decisive observation should not have to earn access to a specialist by failing another round of standard questions.

After any intervention, check the transaction again from the relevant location and ask the customer to confirm recovery. Then reconcile orders attempted during the disruption. Restoring the ability to take new orders and accounting for orders already submitted can involve different teams and different deadlines. A single incident can end while a customer still has a valid claim on the organisation.

## A support channel carries risk in both directions

In November 2023, Okta reported that files accessed during a compromise of its customer support system included browser diagnostic archives containing session tokens. A later update described a separate report containing support users’ names and email addresses.[^12] The company’s account describes a security failure in an ordinary support process. An entirely cooperative customer can send a file that would be dangerous to retain in a widely searchable collection.

I would treat a customer message, a web address, an attachment, pasted code and the text extracted from a document as untrusted material. Each can be useful evidence. None acquires authority over a workflow by entering the conversation.

![Checks protect people on both sides of the conversation](exhibits/exhibit-08.svg)

_Exhibit 8. Screen incoming material before display and hold unsafe drafts before delivery. People can challenge a judgement about tone._

### Before the adviser sees it

Check file types, sizes and structure at entry. Isolate uploads from workstations and operational systems. Scan for malicious content and parse permitted formats in a restricted environment without production credentials. Hold suspicious files for security review. Give the adviser a safe rendering or a clear explanation of why the attachment is unavailable, together with another way to collect the minimum evidence needed.[^13]

Handle links through a protected service, including a fresh check when opened. A legitimate address at the time a message arrives may have a different destination later. Microsoft documents one implementation of delivery and click-time checks, with differences by policy and client.[^14] An adviser should have a route to report a suspected phishing attempt without visiting the destination.

Remove or mask secrets and unnecessary personal details before material reaches a model, an analytics store or a reusable knowledge queue. Restrict access to originals, set retention periods by purpose and trace any authorised export. A parser can remove executable content and still leave a perfectly legible instruction that attempts to redirect the model. Conventional security controls and language understanding cover different hazards. OWASP identifies indirect prompt injection and excessive tool permissions as separate risks. Retrieval alone offers no reliable defence against either.[^15]

The person reading the message needs protection too. Offer to mask abusive passages, retain a restricted original for review and make supervisor support easy to request. Preserve the underlying complaint and any urgent facts. A customer quoting a threat they have received may sound threatening to a classifier. Someone writing brusquely in a second language may be trying to convey urgency. Neither should lose a place in the queue because of a sentiment score.

### Before the reply leaves

Suppose an exhausted adviser starts to send, ‘I’ve told you twice. Read the instructions.’ A pre-send check can pause dispatch, identify the dismissive wording and offer a draft that reflects what the customer has already tried. ‘You said the phone was on charge. When your sister called, did you hear the handset itself ring?’ The adviser can change the text or seek a quick review. Once the original has reached the customer, a quality flag can do little to prevent the harm.

Now suppose the draft contains somebody else’s repair address. A helpful rewrite is an inadequate response. Block transmission at the delivery service, check the recipient and the source record, and route suspected disclosure to the appropriate reviewer. Apply the same checks to replies composed autonomously, including their attachments and links. Check commitments too. A beautifully worded promise of compensation can exceed the authority of its author.

A live voice call sets a practical limit. A system can check a generated sentence before playing it. It cannot recall words a person has already spoken. For live advisers, use discreet prompts, a way to pause a call and rapid supervisor support.

Keep a distinction between a judgement about tone and a hard restriction on disclosure. Provide timely appeals, a supervisor who can release a wrongly held message, and an approved short acknowledgement for urgent cases while a fuller reply is checked. An emergency route must preserve the restrictions on secrets and unauthorised actions. Test false alarms across languages, review overturned decisions and publish the purpose and retention rules to staff. Recording every abandoned draft for individual performance rankings would give people a good reason to avoid the tool.

## A reference architecture for a service that can finish the job

The durable centre of the design is the case record. The conversation is one view of it. Voice, messaging, email and the web can all add evidence without gaining the same right to read it back. A caller may report a problem before verification. Looking at private records or changing them requires an appropriate identity check. This is how the person with the debt notice can be heard without being given access to an account.

![One case and one knowledge service support both routes](exhibits/exhibit-09.svg)

_Exhibit 9. The worker and the adviser share case evidence. A separate service authorises actions. Outcomes feed review before any knowledge release._

### During the conversation

A gateway screens input. A session service records the channel, language, verified identity where available, organisation, permissions and purpose. A router checks urgency, explicit requests for a person and the skills needed. A case service records the objective, observations, rejected hypotheses, current owner, consent, next commitment and evidence required for completion. It can link a new contact to an existing case after a permitted match. A weak match should prompt a check before records are joined.

The worker and the adviser’s interface consult the same retrieval service under their respective access rights. Each receives the approved evidence it may use. The policy governing an action resides outside the language model. A proposal to book, refund or change access passes through an independent authorisation service. It checks the acting identity, the person on whose behalf it acts, the specific resource, the amount or scope of impact, the policy revision and any required approvals. The receiving business service enforces its own permissions. These design choices draw on NIST’s proposed principles for agent identity and delegated authority.[^16]

For a refund, show the customer the amount, currency and destination through an appropriate channel. Obtain the required confirmation and, where the threshold or risk warrants it, an independent approval. Bind the approval to those exact terms and a short validity period. A change of destination invalidates it. Never infer consent to an irreversible operation from the customer’s desire to have the problem go away.

A booking timeout is an instructive engineering test. The service might have reserved the slot and lost the reply. Record the intended operation with a unique key. If the booking system can record the key and the reservation in one transaction, a retry with the same intent and key can recover the result. Reject changed details under that key. Where a partner cannot offer that guarantee, check its records or ask a person to reconcile the uncertain result before trying again. A log entry in the AI service cannot prevent a second booking at the partner.[^17]

### While the customer is away

Publish case events reliably alongside state changes. Background processes can reconcile unsettled operations, chase missed appointments, schedule a call-back, sample outcomes for review and propose knowledge amendments. A duplicate event must not create another promise. A delayed event about an old booking must not overwrite a newer cancellation. Record the sequence, ignore duplicates and send unresolved conflicts to a named queue.

Trace the evidence revision, model version, policy result, approval, operation reference and downstream outcome. Restrict and minimise the trace itself. Track delays, tool failures, retrieval misses, model and tool spend and how often customers return. Put limits on calls, tokens, elapsed time and retries by case and organisation. When a limit is reached, preserve progress and arrange help. A customer should never have to guess that a budget has run out.

If retrieval fails, withdraw unsupported advice. If the authorisation service fails, suspend writes. If the model fails, keep the case, manual search and staffed channels available. In a widespread outage, route known incidents through approved updates and reserve human capacity for exceptions. Test the fallback with the people who will actually be on shift. A switch labelled ‘manual’ is of little value if nobody has retained the permissions or the practice to use it.

## How much capacity does a genuine fix release?

A chief financial officer considering automation will eventually ask how many people the centre will need. I would ask for the specialist rota before answering. An hour saved on routine enquiries may do little for the specialist who has to put a failed intervention right.

The [capacity model](/insights/ai-customer-service#model) uses illustrative assumptions throughout. The figures describe no particular employer or supplier and should not be read as survey results or forecasts. Assume a steady intake of 160,000 distinct new problems a month. Follow each for 30 days from first contact, wherever the customer goes next. For the calculation we can verify the outcome of every claimed fix, even when the customer never returns. In practice, that last assumption is the hardest to meet.

![More closure claims can hide fewer genuine fixes](exhibits/exhibit-10.svg)

_Exhibit 10. The stress case claims 112,000 automated closures against 96,000 under controlled autonomy, yet verifies only 84,000 autonomous fixes against 91,200._

### Build the figure from the work

In the controlled scenario, the system claims to have closed 60 per cent of the problems on its own. Of those 96,000 claims, 5 per cent prove false. That leaves 91,200 genuine autonomous fixes, or 57 per cent of the original demand. Of the 4,800 false closures, 3,840 lead to a return to human support. The other 960 remain unresolved.

The team also receives 64,000 problems for which the system claimed no automatic closure. A tenth of those need one further contact. Including cases that return after a false closure, advisers handle 67,840 distinct problems across 74,240 contacts. We assume they resolve 97.5 per cent of those distinct problems, allowing for repeat contacts. That gives 66,144 human resolutions. Add the autonomous fixes and the centre resolves **157,344 problems**. Counting a specialist consultation as another resolution would flatter the result.

Allow 11 minutes of front-line work per contact, including notes, plus 30 minutes of specialist work on a fifth of contacts. For each full-time equivalent (FTE), take 160 paid hours a month, remove 25 per cent for leave, training and other unavailable time, allow 80 per cent occupancy of the remainder and divide by 1.20 for peak cover. That gives 4,800 planned handling minutes per FTE. Divide each team’s minutes separately and round upwards. The result is 171 front-line staff and 93 specialists, plus ten knowledge staff and ten supervisors.

Loaded monthly costs of US$5,000 per front-line FTE, US$8,000 per specialist or knowledge FTE and US$9,000 per supervisor give a wage bill of US$1,769,000. Add US$60,000 for the common platform and US$45,000 for AI operations and integration. Across all incoming problems, assumed model compute, retrieval and tool use average US$0.40, US$0.10 and US$0.10 respectively. Allow US$20 in redress per returning false closure and US$25 in external investigation per unresolved problem. Some cases incur both. The total is US$2,113,200, or **US$13.43 per genuine resolution**.

In the stress case the system claims 16,000 more closures than under controlled autonomy, but a quarter of its claims are wrong. It delivers 7,200 fewer genuine autonomous fixes. Of the 48,000 cases for which the system claims no closure, a quarter generate a second contact. Add 22,400 customers returning after a false closure and the front line has 82,400 contacts to handle.

Each contact now takes 15 minutes and a quarter need another 40 minutes from a specialist. The centre needs 172 specialists, against 120 in the baseline without AI. Compute, retrieval and tools together rise from US$0.60 to US$2.50 per incoming problem. The centre spends US$3,973,000 to resolve 152,640 problems, or US$26.03 each. A procurement team negotiating a lower price per model call would be working on only part of the problem.

![Fewer returns can conceal a worse outcome](exhibits/exhibit-11.svg)

_Exhibit 11. When fewer customers return after a false closure, repeat contact falls. If staffing falls with it, each fix costs less even as the centre resolves 1,872 fewer problems._

The full scenarios change several assumptions at once. For the assisted team we assume front-line handling time falls from nine to seven minutes and repeat contact from 20 to 12 per cent. Both changes need testing locally. Neither comes from the productivity estimate at the software company.

To isolate one effect at a time, start each test from controlled autonomy. Raise the share of false closures among automated claims from 5 to 20 per cent and leave everything else unchanged. Required staffing rises from 284 to 325 FTEs and cost per resolution reaches US$17.34. Raise only compute cost from US$0.40 to US$2 per incoming problem and the unit cost reaches US$15.06. The ranking is specific to these assumptions. Its practical use is to decide which estimates deserve expensive field measurement.

Now make it harder to get back to a person. Suppose only 40 per cent of customers whose cases were wrongly closed return, down from 80 per cent. Across all incoming problems, repeat contact falls from 6.4 to 5.2 per cent. The cost per genuine fix slips from US$13.43 to US$13.38 if the centre takes seven posts off the payroll. Keep those five advisers and two specialists on the rota and the cost rises to US$13.65 per fix. Either way, 1,920 fewer cases reach an adviser. At the assumed human success rate, that is **1,872 fewer problems solved**. With staffing matched to demand, making it easier to call back would make both headline efficiency measures look worse.

### Could a centre of 500 operate with 100 people?

Work backwards. Keep the 20 oversight and knowledge roles. That leaves 80 of the original 480 operating FTEs. If the remaining work has exactly the old mix, handling times and repeat rates, the system must remove five sixths of the workload. In the model this means genuinely resolving 83⅓ per cent of all incoming problems autonomously, with no false closures. It leaves 60 front-line staff and 20 specialists. The assumptions make the arithmetic possible. The stress case explains why I would decline to set it as a staffing target.

Imagine one adviser completing 50 enquiries an hour while AI independently resolves 100 more. That is 150 completions across the service. Each of the adviser’s own enquiries takes 72 seconds on average. Now ask the adviser to spend just 12 seconds checking each automated case. Supervision takes 20 minutes of that hour. At the original pace only 33 whole human enquiries now fit. These invented rates might illustrate very short transactions. They would be a poor way to plan complex technical support.

Before changing a rota, replay actual arrivals by interval, language and skill, including absences, simultaneous incidents and minimum safe cover. Test waiting times and abandonment under peaks. A monthly allowance cannot guarantee a service level. A released hour becomes a cash saving only if expenditure actually falls. It may be worth more spent on training, preventing repeat faults or keeping a specialist available through the evening. Establishing a profit effect also requires transition costs, the value of retained business and the consequences of error. The size of the centre tells us none of those things.

## How to find the customer who did not come back

Define containment as the share of automated conversations that end without human involvement. Used alongside contact volume, it can help forecast demand on the next queue. A customer who got the answer they needed and one who simply gave up can look exactly alike on that measure.

Intercom’s published rules, for instance, distinguish a confirmed resolution from an assumed one when a person leaves after an answer without seeking more help. A return for assistance in the same conversation within 48 hours of the first answer can reverse the charge.[^18] Those are intelligible billing rules. A customer who telephones a different department the following week illustrates the gap between a billable conversation and a durable result.

I would ask the service owner to reconcile a cohort of problems as carefully as the finance team reconciles a payment run. Start at first contact. Match contacts across channels by permitted identifiers, affected object, symptom and time. Check a sample of merges and splits manually. Give unlinked contacts and early abandonments a visible place in the report. Forcing people to authenticate merely to improve a measurement would repeat the opening mistake.

### Fix the denominator before the pilot

Record the agreed outcome and acceptable evidence for each problem type in advance. Choose a follow-up window long enough to observe a failure. A successful sign-in can verify a password recovery. A corrected recurring charge may need another billing cycle. Compare mature cohorts of the same age and show the work still open. Never make the newest week look better by giving it less time to fail.

**Resolution.** Divide distinct problems with verified, lasting outcomes by all in-scope problems that entered the mature cohort. Show unresolved and unknown outcomes beside them so that the three shares add to the whole. Count a first-contact fix only when the agreed outcome was achieved during that contact and survived the window without further work on the same problem. A live transfer may still finish within that contact. Report it separately. Show customer-confirmed fixes both per eligible problem and per respondent, with the invitation and response rates.

**Effort and elapsed time.** Measure the share of all problems in the cohort for which the customer got back in touch about the same issue. Distinguish planned follow-up from having to chase. Report the median and upper tail of time from first approach to verified recovery, alongside the share still open at each horizon. Include a short question about effort, record repeated explanations and show customer satisfaction (CSAT) with the scale, positive threshold, respondents and non-response. Analyse by channel, language, issue, severity and requested human access.

**Continuity and judgement.** Divide accepted transfers carrying the decisive facts and next commitment by all attempted transfers. Count calls for a person that went unanswered. Among suggestions actually displayed, measure acceptance, editing and rejection. Audit a sample of each for correctness. Pair those figures with concurrent workload, missed breaks, exposure to abuse, queue age and specialist backlogs. Measure the share of distinct cases reaching a specialist by reason and severity. A rise in appropriate referrals can be an improvement.

**Control and cost.** Divide incorrect actions by all executed actions and report severity, losses and reversals. Track confirmed security incidents per thousand contacts as well as absolute counts. Report blocked attempts separately and investigate serious disclosures individually. For knowledge, measure active guidance past its review date, time from policy change to a correct answer and the share of sampled answers that used an obsolete rule. Divide the full service cost, including failures and review, by verified distinct fixes. Always show that figure beside coverage and the unresolved count.

![A cheaper case must still pass the service test](exhibits/exhibit-12.svg)

_Exhibit 12. Check outcomes, access, staff load and harm before widening authority. An unsafe action can stop a route regardless of savings._

The service cannot learn much about silent failures by asking only satisfied customers to fill in a questionnaire. Sample apparently successful exits as well as transfers, abandonments and returns. Where contact is permitted, use a brief independent follow-up on the customer’s chosen channel. Check available downstream records. Have reviewers who do not know which system handled the case judge the evidence against the same rubric. Resolve disagreements and weight deliberately oversampled groups back to their share of demand.

If some outcomes remain unknowable, publish a range. The lower bound counts only verified fixes. The upper bound adds every unknown to them. If the investment case depends on almost every unknown turning out to be a fix, the next investment should be in finding out.

## What I would authorise first

Begin with a service team that can already tell when a task has succeeded. Give it time to reconstruct a baseline, repair missing knowledge and practise taking over an interrupted case. Ask experienced advisers to identify the questions that actually changed a decision. Test proposed suggestions in the background on permitted cases. Then expose them to a limited group with no new authority to act.

Where practical, randomise teams or shifts so that advisers sharing knowledge and queues do not routinely serve as each other’s controls. Balance volume, tenure, language and case mix. Compare everyone assigned to each condition, including cases that moved to a person, and report eligible and ineligible work separately. Allow for clustering when estimating uncertainty. Where randomisation is impractical, stagger the introduction, check earlier trends and disclose the other changes that could explain a difference.

Move next to a narrow, reversible action such as reserving a cancellable appointment. Before launch, agree the minimum acceptable improvement, the largest tolerable deterioration in each protected outcome and the sample and observation period needed to judge both. However much time the system saves, I would withhold further powers if the data cannot rule out a material decline in access to a person. Require a successful rehearsal of cancellation, duplicate delivery, an unavailable partner and a missed handover. Review false closures with the team that can fix their cause.

Widen the remit one decision at a time. A confirmed cross-customer disclosure or unauthorised irreversible action should suspend the affected capability immediately. For slower deterioration, use agreed limits on verified outcomes, customer effort, staff load and wait times. Give the duty manager the power to withdraw the route, restore staffed handling, identify affected cases and oversee remediation. The knowledge team should follow the same discipline when releasing a changed rule. NIST’s generative AI profile provides useful guidance on verifying sources and defining conditions for deactivation.[^19]

I would judge the investment by what happens on the next difficult call. The adviser can see that the handset rang, that the display passed its test and that the customer still cannot find their photographs. There is time to investigate because routine work has been dealt with competently. The customer does not have to begin again.

The person holding the debt notice should be able to dispute it without first becoming a customer. If the business can say who will investigate and when an answer is due, it has made a start. It earns the right to close the case by keeping that promise and dealing with what the investigation finds.

## Research scope and limitations

This independent analysis draws on public material reviewed through 28 December 2026 and the author’s experience of building technical support operations. No private case records or interviews were used. The complaint is a reported experience. The tax audit, workplace studies, field research and incident reports concern different settings and cannot be pooled into a single estimate. Supplier documentation describes available features or accounting rules. It offers no independent comparison of service quality.

The phone, collection policy, checkout incident, messages and operating designs are illustrative. Device examples do not constitute repair instructions. The proposed controls require adaptation to local obligations, accessibility needs and risk. The capacity model assumes steady demand, at most one return, a fixed human success rate and observable outcomes. It excludes transition costs, long-term losses, major incidents and detailed queue dynamics. It is intended to expose assumptions that a pilot must test.

## Sources and notes

All web sources were consulted on 28 December 2026. Dates below refer to publication or revision where available. Live guidance can change.

[^1]: US Consumer Financial Protection Bureau, [Chatbots in consumer finance](https://www.consumerfinance.gov/data-research/research-reports/chatbots-in-consumer-finance/chatbots-in-consumer-finance/), 6 June 2023. See the discussion of chatbot types and ‘Failure to provide meaningful customer assistance’, note 39, complaint 3714611, 24 June 2020. One person’s account, without a finding on the underlying debt.

[^2]: Mo Wang and colleagues, [Can’t get it out of my mind](https://pubmed.ncbi.nlm.nih.gov/23895040/), _Journal of Applied Psychology_, November 2013, pp. 989–1004. Daily diary study, 149 employees and 1,189 observations. The analysis compares days within individuals.

[^3]: D. M. Rempel and colleagues, [A randomised controlled trial evaluating the effects of two workstation interventions](https://pmc.ncbi.nlm.nih.gov/articles/PMC2092482/), _Occupational and Environmental Medicine_, May 2006, pp. 300–306. One employer, 182 operators, blinded medical assessment. Adjusted hazard ratio for new neck or shoulder disorders with arm support, 0.49 (95% confidence interval 0.24–0.97). No AI intervention.

[^4]: Lawrence Brown and colleagues, [Statistical Analysis of a Telephone Call Center](https://faculty.wharton.upenn.edu/wp-content/uploads/2012/04/Brown-etal-CCdata.pdf), _Journal of the American Statistical Association_, March 2005, sections 1–3. One Israeli bank, all of 1999. The within-day comparison uses regular weekdays in November and December.

[^5]: UK National Audit Office, [HMRC customer service](https://www.nao.org.uk/wp-content/uploads/2024/05/hmrc-customer-service.pdf), 15 May 2024. See summary paragraph 9, part one, figure 6, and part three on caller waiting time. Historical administrative totals for one tax authority. Waiting excludes the initial recorded messages.

[^6]: Randall Hunt, [Amazon Connect and Amazon Lex integration](https://aws.amazon.com/blogs/aws/new-amazon-connect-and-amazon-lex-integration/), 3 August 2017. AWS, [Generative assistance for advisers](https://aws.amazon.com/about-aws/whats-new/2023/11/amazon-q-connect-generative-ai-powered-agent-assistance-real-time/), 28 November 2023, and [Model Context Protocol support](https://aws.amazon.com/about-aws/whats-new/2025/11/amazon-connect-mcp-support/), 30 November 2025. One demonstration and two product announcements, with no comparative outcome sample.

[^7]: Apple, [Important safety information for iPhone](https://support.apple.com/guide/iphone/important-safety-information-iph301fc905/ios), ‘Handling’. Google Pixel Help, [Fix a Pixel phone that won’t charge or turn on](https://support.google.com/pixelphone/answer/7167687?hl=en), ‘Troubleshoot your screen’ and manual reset warning. Live, device-specific guidance. The dialogue and proposed workflow are original illustrations.

[^8]: Patrick Lewis and colleagues, [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://proceedings.neurips.cc/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html), _NeurIPS_, 2020. Research on knowledge-intensive language tasks. The support design and publication controls here are the author’s proposals.

[^9]: Consortium for Service Innovation, _Knowledge-Centered Success Practices Guide_, [Technique 5.1, KCS Article Structure](https://library.serviceinnovation.org/KCS/Knowledge-Centered_Success_Practices_Guide/301-Evolve_Loop/Practice_5_Content_Health/Technique_5.1) and [Technique 5.2, KCS Article State](https://library.serviceinnovation.org/KCS/Knowledge-Centered_Success_Practices_Guide/301-Evolve_Loop/Practice_5_Content_Health/Technique_5.2). Living practice guidance on reusable content, audience, confidence and governance.

[^10]: Erik Brynjolfsson, Danielle Li and Lindsey Raymond, [Generative AI at Work](https://academic.oup.com/qje/article/140/2/889/7990658), _Quarterly Journal of Economics_, published online 4 February 2025. Tables I–III, figure III and section VII.C. Staggered rollout, 3,006,395 chats and 5,172 agents at one software company. Outcomes use the firm’s definitions. The number of observations varies by measure.

[^11]: Yiwei Wang, Chuan Zhu, Tianjun Feng, Lauren Xiaoyuan Lu and Bingxin Jia, [Agentic AI and Human-in-the-Loop Interventions](https://arxiv.org/abs/2605.14830), preprint, revised 1 June 2026, sections 3–5, tables 1–4. Worker-level randomisation, 15–31 August 2024 treatment, 647 workers, 115,243 ratings from 680,676 chats including baseline. Regressions use worker-days and standard errors clustered by worker. Subgroup estimates cannot be combined by weighting them with raw chat counts.

[^12]: Okta Security, [Root cause and remediation](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/), 3 November 2023, and [Update and recommended actions](https://sec.okta.com/articles/october-security-incident-recommended-actions/), 29 November 2023. The company’s own investigation of one incident, with a broader finding in the update.

[^13]: OWASP, [File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html), living technical guidance. File validation, isolation, storage and scanning are complementary controls.

[^14]: Microsoft Learn, [Safe Links overview](https://learn.microsoft.com/en-us/defender-office-365/safe-links-about), updated 14 October 2026. Implementation example subject to configuration and client coverage.

[^15]: OWASP GenAI Security Project, 2025 edition, [LLM01, Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) and [LLM06, Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/). Threat categories and mitigations, without incidence estimates.

[^16]: Harold Booth and colleagues, NIST, [Design Tenets for Agent Identity Management Systems](https://www.nist.gov/blogs/cybersecurity-insights/design-tenets-agent-identity-management-systems), 27 October 2026, tenets 1–5. A proposed design approach in a technical blog, without regulatory force.

[^17]: Malcolm Featonby, [Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/), _Amazon Builders’ Library_, undated. Engineering guidance on request identifiers, atomic recording and changes of intent. Actual guarantees depend on the receiving service.

[^18]: Intercom, [Fin AI Agent outcomes](https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes), live help, ‘Resolution definition’. The 48-hour rule concerns the same conversation and the first answer. Product accounting terms can change.

[^19]: NIST, [Artificial Intelligence Risk Management Framework, Generative Artificial Intelligence Profile](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf), NIST AI 600-1, 26 July 2024. Actions MS-2.5-003 and MG-2.4-004 address verification of sources and deactivation criteria. Voluntary, cross-sector guidance.
