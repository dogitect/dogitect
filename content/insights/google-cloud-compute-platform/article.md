---
title: 'Architecting the AI-Native Cloud: From Prototype to Production'
subtitle: 'What a last-minute order, a revoked permission and a GPU bill reveal about designing AI services that businesses can depend on.'
description: 'A field guide to choosing cloud infrastructure for AI, recovering interrupted work and working out when running your own GPUs could pay.'
updated: 2026-12-28
imageAlt: 'Rows of server racks flank a brightly lit aisle in a data centre.'
author: DOGITECT Insights
seoTitle: Architecting the AI-Native Cloud | DOGITECT Insights
ogDescription: What happens when the model is right and the order still fails? Three cloud designs show how to recover work and weigh the cost of running inference.
---

At 16.52 a maintenance planner has eight minutes to reserve the last compatible pump seal before the courier leaves. The assistant reads the service bulletin, checks the serial number and finds the part. The planner clicks Reserve. The screen goes blank.

At the demonstration, the audience applauded. It had taken the assistant seconds to find the right seal in a folder of poorly scanned bulletins. Now the planner wants to know whether it is safe to click again.

In this hypothetical incident, the model engineer can reproduce the correct part number. The cloud engineer can show that the application is healthy. The warehouse manager can see that the stock count has fallen by one. None of them can yet say whose order took the last seal.

The most valuable change to the design might be a reference number the warehouse can receive twice and act on once.

## Executive summary

A trial can end with someone checking a sample of answers. Once a service accepts an order, the business owes the customer an account of what happened to it. **Design around the point at which the business makes a promise.** What will count as proof that it kept that promise? How long can the customer wait for proof, and what will it cost to obtain?

The planner can abandon a search by closing the browser. Closing it after she clicks Reserve leaves the warehouse with a question to settle. Both actions can share a screen, an application and a model, yet they need different recovery rules. One database and a background process may be enough to handle the difference.

Before buying more capacity, ask the team to demonstrate what happens when work stops halfway through. Kill the process just after the warehouse accepts the request. Revoke the planner’s access while a document is in the cache. Hold back a model response until the courier has gone. Watch what the next operator can establish without guessing.

In the catalogue example below, the model bill for one million submissions is US$378. If the share that needs human review rises from 0.5 to 0.6 per cent, reviewers have another 1,000 records to check. At two minutes each and US$36 an hour, that adds US$1,200. Before buying GPUs, the investment committee needs to know how many **correct records the whole team can deliver on time**.

## What disappears in a demonstration

A demonstrator does a great deal of unrecorded engineering. She selects a legible bulletin, recognises a superseded part, waits through a pause and starts again when a response looks odd. She knows which of two contradictory tables to trust. When the service moves into a depot, these small judgements pass to people working against a clock, often without the same information.

Some problems remain invisible even to a conscientious test team. In September 2025 Anthropic described how a routing defect initially affected about 0.8 per cent of requests to Claude Sonnet 4. In the worst hour on 31 August the share reached 16 per cent. Requests in a conversation tended to return to the same server. A user who encountered the problem could therefore encounter it repeatedly.[^1]

Those percentages measure exposure to a routing defect. They tell us neither the proportion of incorrect answers nor the prevalence of such faults across the industry. Their significance for a buyer is more specific. Repeated exposure can turn a modest fleet-wide rate into a persistent problem for one account. Testing a fresh request a thousand times can miss what happens to one customer on her fifth attempt.

![A successful search, an uncertain reservation and a last-minute order require three different kinds of evidence.](exhibits/01.svg)

The same question about a part can lead to a quick lookup, a long investigation or a proposal the service must refuse. An AI-native design has to allow for that variation while there is still time to act. For the first design review, give the team the correct part number. Then break the warehouse connection just after the order goes through. What can the planner safely do next?

## What is the workload asking of the cloud?

Begin with a short account of a working day. Who uses the service, at what times and from which sites? What arrives at shift change? How many pages must be read? How often does the answer require a second call or a write to another system? For each class, obtain distributions of input size, output length, tool calls and elapsed time. Preserve their relationships. The longest documents may also be the ones that trigger the most expensive investigation.

Consider an illustrative shift change. Sixty planners each submit one search in thirty seconds. At a steady two searches a second and a mean of six seconds in the service, expect about twelve searches in progress on average. If a dependency slows and mean residence time rises to twenty seconds, the equivalent steady-state figure is forty. A short burst need never settle at either level. Replay the actual arrival pattern to size the service. Multiplying a daily average by a guessed peak factor conceals precisely this interaction.

At midday the depot may tolerate a minute for a complex compatibility check. At 16.59 the same delay could cost the planner the collection. If the queue alone will take a minute and she has thirty seconds left, tell her immediately whether she can call the warehouse. Put the latest safe time to **begin** that call in the specification.

![Six workloads demand different measurements, execution patterns and reasons to change architecture.](exhibits/02.svg)

Put the remaining constraints on the same page. Name the countries in which source data, prompts, intermediate files, support logs and backups may be handled. Identify the party authorised to decide each question. State the monthly spending limit and the maximum exposure on one job. Agree how much downtime each function can tolerate, how far back it can afford to lose changes and how long the team can operate manually. An undocumented requirement for a second region can overwhelm every saving made on inference.

A service bulletin can establish which seal fits. It cannot establish who holds the last one. A search index may make the bulletin easier to find. No improvement in retrieval quality turns yesterday’s stock report into a reservation system.

## Two choices that are often made together

Where should the application run? Who should operate the model? A product team can run a small web application at the edge and buy inference from a remote provider. The same application can later send a particular task to a private GPU pool. Conversely, moving the web service into a Kubernetes cluster changes little about the behaviour of a model reached over the same external API.

**Place the application close to the work that dominates its deadline.** A nearby edge runtime can handle authentication, request shaping and streaming. If a reservation requires six consecutive database calls across an ocean, run that part of the application beside the warehouse database. Measure the round trips saved before moving sensitive state.

A service timeout illustrates why placement and execution rules matter. Google Cloud documents a five-minute default and a maximum of sixty minutes for Cloud Run service requests. After a timeout the caller can receive an HTTP 504 while the container continues processing.[^2] Extending the limit may help a slow read. It gives the planner no evidence about a write. Cloudflare Workers, meanwhile, documents a 128 MB memory limit per isolate, which may serve concurrent requests.[^3] A proxy that streams files through bounded buffers and one that expands several compressed manuals in memory present quite different risks on that runtime.

![Application placement and inference ownership are independent decisions.](exhibits/03.svg)

A serverless container is a reasonable starting point for regional application logic, document parsers and libraries with native dependencies. Run a durable consumer or a job when work must proceed without a client. A virtual machine earns its place when a team needs a particular driver, a long-lived process or precise control over a warm runtime. In return, somebody owns patching, replacement and capacity during an upgrade.

Managed Kubernetes becomes attractive when several teams genuinely share a scheduling problem. Separate pools for scarce accelerators, placement rules for large models and limits on who can displace whom can justify the operating effort. Google Kubernetes Engine (GKE) documents the use of GPU node pools tied to zones with the required hardware.[^4] The team still has to arrange supply, drain a node with work in flight and decide which customer waits. One well-understood queue feeding a small set of machines can be easier to reason about.

**Buy inference while the shape of demand is uncertain**, provided the provider can meet the processing, retention and performance terms. Measure total time from the application, quota refusals and behaviour under a change of model version. With self-hosted open weights, the team can pin the artefact, choose precision and control scheduling. It also takes responsibility for runtime compatibility, evaluation, spare capacity and upgrades. For a hybrid, start with an explicit division of work, such as public catalogue descriptions on a managed API and restricted records on an approved private runtime. A silent switch between them changes the conditions under which the answer was produced.

Ordinary CPUs can usually handle policy decisions, validation and orchestration. Profile parsing, embedding and reranking separately. Accelerating one of them is worthwhile only if it removes a measured constraint at an acceptable cost. Paying for a GPU to wait while a human approves a stock movement is a scheduling error.

## The architecture of an interrupted order

The model can suggest a reservation. Only the warehouse can confirm one. The diagram shows who takes responsibility between those two events. Several of these duties can sit in a single process.

![A regional application controls two paths. Reads can stream, while accepted work is recorded before dispatch and only an authorised adapter may reserve stock.](exhibits/04.svg)

### The part of the request that can be abandoned

The edge authenticates the session, limits request size and rejects obvious abuse. The regional application verifies the identity assertion and derives the tenant from trusted membership records. If the form names a different tenant, the application rejects the request before reading any of its data.

For a read, give the request one deadline. Deduct the time already spent on the network and on access checks before allocating the remainder to retrieval and inference. Bound the number of passages, the input and output tokens and the number of tool calls. A long context can be valuable, but every additional passage consumes time and may introduce a contradictory revision. If retrieval fails, the interface can still offer an authorised document search. If access cannot be established, withhold the material.

Stream only content suitable for immediate disclosure. A progress message can appear while the service checks a part number against a table. Hold a safety-critical instruction until the evidence and applicable restrictions have been checked. A final filter cannot withdraw a sentence already displayed. Mark incomplete streams as such, propagate disconnection where possible and account for any generation the supplier continues to bill. Measure the first useful content separately from the first token. A greeting can arrive immediately while the planner waits for the part number.

### The part the business has accepted

When the planner clicks Reserve, the client sends a stable identifier for that order. The application binds it to the tenant, the authorised action and a fingerprint of the details that matter. A second click with the same key and details returns the existing operation. Changing the quantity or depot under that key is a conflict. Two deliberate orders for the same part need two identifiers.

In one database transaction, record the task, reserve its spending allowance and write an instruction for dispatch to an outbox. Only after commit may the application return an acceptance receipt and a status address. A relay publishes outstanding instructions to a queue. This arrangement closes the gap in which a database write succeeds but publication fails. It can still produce duplicates if the relay crashes after publishing.[^5] Cloudflare Queues, for example, documents at-least-once delivery by default.[^6]

The consumer acquires a time-limited claim on a step. Each new claim receives a higher generation number. Conditional updates prevent an old worker returning late from overwriting a newer result. Save the validated proposal with its input, model and policy versions before moving on. Reuse it while valid. A crash after paid generation but before persistence can still incur a second charge. Where the supplier offers no request lookup, include that exposure in the retry allowance.

![A durable task survives duplicate deliveries. An uncertain external write goes to reconciliation before any repeat action.](exhibits/05.svg)

Suppose the warehouse reserves the seal and the reply never arrives. A local lock cannot stop a worker whose claim has expired from sending a late request to the warehouse. Ask the warehouse to recognise the operation key for the full replay period and provide a reliable way to find the original reservation.[^7] Keep the key with the warehouse receipt.

Record ‘outcome unknown’ and look up the key. An empty result on a replica may mean the replica is behind. Even the warehouse’s own register can show no reservation while the first request is still in flight. Repeat the write only if the warehouse can rule out a second reservation, either by deduplicating requests or by confirming that the first request can no longer take effect. Otherwise suspend automatic retries and assign the case to someone who can check the register.

Allocate concurrent work by tenant and by class. A limit on request count alone favours the tenant sending the longest prompts. Charge estimated token work against each tenant’s share, reconcile the estimate on completion and let idle shares be borrowed until their owners need them. Reserve a small pool for status checks and reconciliation so that a burst of new work cannot prevent recovery.

For a transient read failure, retry at one layer with increasing, randomised delays and a cumulative time and cost limit. For a permanent validation error, return the reason. Exhausted work goes to a dead-letter queue with a named owner, a deadline and a link to the task. A replay tool should display the last confirmed step and require a fresh policy check. Counting dead letters without assigning them leaves the customer waiting indefinitely.

Cancellation has similar timing problems. Before dispatch, an atomic state change can prevent the next worker from starting. Once a reservation may exist, acknowledge the cancellation request, reconcile the original operation and, if permitted, issue a separately recorded release. Until the warehouse confirms the release, the seal may still be unavailable to another depot.

### Who owns each fact?

Use the transactional store for task state, references to permissions, budget reservations and receipts. Store large immutable inputs and outputs as versioned objects with integrity checks. Record the exact object version in the task. Where storage and the database cannot commit together, write to a staging area, verify the object, then commit its reference. Sweep unreferenced objects after a safe interval. A successful upload alone should never start a job.

A knowledge index is a derivative. Record source ownership, effective dates, supersession, access rules, chunk boundaries and embedding version. Build a replacement index alongside the old one and switch only after checking coverage and permissions. For retrieval-augmented generation (RAG), measure whether an authorised, applicable passage reaches the model and whether the answer actually follows from it.[^8] Liu and colleagues found that changing where relevant information appeared affected results in their multi-document and key–value tasks.[^9] Test passage order on the actual workload before paying to send entire manuals.

Keep personal profiles separate from reusable document data. Key any reusable result by tenant, permission scope, source and policy revision, model and other material inputs. Reauthorise at disclosure. A short cache lifetime alone cannot enforce immediate revocation. Define deletion across objects, indexes, prompts, traces and restored backups. Where a record must survive for audit, retain the minimum permitted evidence and document the exception. The cache should be safe to discard on the worst day of the year.

### Authority, evidence and recovery

Give each service a distinct workload identity and short-lived credentials. Keep secrets in a managed store, restrict outbound connections to approved destinations and isolate the tool adapter from public ingress. Network position alone confers no entitlement.[^10] Treat an instruction embedded in a supplier’s PDF with the same scepticism as text submitted by an unknown user. The model can propose a typed action. Application code checks the tool, fields, object ownership, limits and current authority independently.[^11]

For a material exception, show the reviewer the source, proposed change and consequence. Bind approval to the precise operation, parameters and expiry time. A change of quantity invalidates the approval. Record the initiating identity, service identity, policy version, decision, approver and downstream receipt in a protected audit trail. Keep diagnostic traces separate, redacted and short-lived. Assign each paid attempt to the original task and cost centre, including failures after the user has left. Release unused budget when the job closes and reconcile late supplier charges against the same task.

Availability describes how often the service meets its promise. A recovery time objective (RTO) sets the tolerated interruption after a disaster. A recovery point objective (RPO) sets the tolerated loss of recent data in time.[^12] Set them separately for the register and the search index. Restore an isolated copy, check object references, reconcile downstream changes since the recovery point and fence the previous writer before reopening writes. Test that revoked permissions stay revoked after restoration.

The recovery path itself can fail. On 11 December 2024 a telemetry deployment overwhelmed Kubernetes control planes at OpenAI. Staging had passed. Larger clusters behaved differently, DNS caching delayed visible symptoms and removing the offending service required access to the impaired control plane.[^13] For a release affecting every tenant, choose a representative large deployment, allow caches to expire during observation and rehearse a way to stop the change when the usual management interface is unavailable. A version history is useful only if someone can put a working version back into service.

## Three architectures under different constraints

These are hypothetical reference scenarios. Volumes, service targets, support arrangements and budgets are design assumptions. The named services and published limitations are real. None of the scenarios reports a customer deployment or a measured performance result.

### 1. A small publisher can afford to wait

A two-person software business prepares release notes for 400 project maintainers. Each uploads a change log and receives an editable draft linked to the original entries. The maintainer alone can publish. Losing a draft is inconvenient. Accidentally publishing a confidential issue title would jeopardise the product.

Assume 2,000 drafts in a month, up to 40 submissions in a minute after a popular release and a target of five minutes for a finished draft. Inputs are text files limited to 2 MB. The service accepts only projects cleared for its contracted processing locations. The founders can support a working-day recovery for drafts, provided the original input can be resubmitted. They cannot staff a cluster overnight.

One candidate is a regional container with a managed relational database. It is a good fit if the product must clone repositories, run native parsers or coordinate complex writes. At this stage the product accepts an exported file. A simpler arrangement uses a Cloudflare Worker for access and status, private R2 objects for the text, D1 for job records and Cloudflare Queues for delivery to a consumer that calls a managed model.

![A release-note service keeps the original in object storage and the job in D1. Only the maintainer publishes.](exhibits/06.svg)

D1 documents a 10 GB limit per database on Workers Paid and executes queries one at a time within an individual database.[^14] Keep files out of it. Use its transactional batch facility to write the job and dispatch record together.[^15] A scheduled sweep picks up unsent records. The consumer writes a draft under a versioned object key and conditionally marks that version ready. If a second delivery arrives, it can return the saved result. The UI can show the original changes while generation is unavailable.

Suppose the founders set aside US$60 a month for inference. At 2,000 drafts and an average of 1.2 paid attempts per draft, that buys 2,400 attempts at an average of 2.5 US cents each. The allowance excludes platform and support costs. After parsing, count the tokens and estimate the maximum charge. If the file exceeds the model’s context limit or the available budget, let the maintainer choose which sections to process. Cap paid retries, keep a manual editor available and stop accepting new generation jobs when the uncommitted balance runs out. A per-project limit prevents one automated upload from taking the whole allowance.

For the burst test, put all 40 drafts in the queue together. With four concurrent calls and no overhead, ten successive groups have thirty seconds each to finish inside five minutes. A single very long file can upset that neat arithmetic. Test mixed lengths, provider throttling and the time needed to save results. Move parsing into a container when profiling justifies it. Move the register when measured write contention threatens the deadline. Neither change requires transferring the right to publish.

### 2. A maintenance network needs to know who can act

Return to the depot. Assume 3,000 staff, 600,000 technical documents and a peak of 25 searches a second. One in twenty searches leads to a proposed reservation. Contractors can read only the manuals for their current sites. The business requires approved in-country processing, immediate enforcement of access withdrawals on subsequent disclosures and a separate approver for exceptional stock transfers. The warehouse remains the sole authority for reservations.

A managed enterprise search product is a credible candidate if its connectors, permission model and update interval satisfy these terms. AWS documents that Amazon Q Business connectors pick up access-control list changes on source crawls.[^16] That mechanism alone cannot demonstrate the required behaviour between crawls. A decisive acceptance test is to warm an answer cache, remove the contractor from the site, then repeat the question without starting a new session.

Choose a regional container service beside the enterprise identity, document and inventory systems. A synchronisation process records approved document versions, extracts applicability tables and updates a search index partitioned by tenant. A query applies coarse access filters, then checks candidate identifiers against current entitlements before passing any protected text to an approved regional model. Buffer sensitive answers and verify authority again at release. If the live check is unavailable, offer only a separate, genuinely public corpus. If measured entitlement checks become the bottleneck, first add a bulk check for the candidate set. Cache grants only if the identity service can enforce revocation across all live copies.

![Search candidates pass through live authorisation. Approved reservations reach the warehouse through a separate durable path.](exhibits/07.svg)

The bulletin owner signs off a replacement version. A comparison set includes obsolete serial ranges, missing annexes, contradictory editions and requests from people who have just changed site. Score retrieval against the correct edition and section, then assess the proposed part against the serial range. A model can quote the right sentence while using the wrong row of the adjacent table. For structured compatibility rules, the deterministic lookup should decide and the model should explain.

At peak demand the service would propose 1.25 reservations a second. If 4 per cent need a second person, three cases a minute reach the reviewers. Each takes two minutes. Six reviewers working continuously would just keep up, with no allowance for variation or breaks.

With two reviewers on duty, the team can clear one case a minute. If the queue starts empty, ten minutes at peak demand leave twenty cases waiting. At an assumed loaded rate of US$36 an hour, four extra people for half an hour would cost US$72. While demand stays at its peak, those four can stop the queue growing. There will still be twenty cases in the queue when the extra cover ends. Compare the cost of extra cover with the cost of missed collections, or set an earlier cut-off for exceptional transfers.

Suppose the depot sets a thirty-minute RTO and a five-minute RPO for the local register after a regional failure. It can tolerate that gap only if the warehouse can list reservations made since the last recovery point and an independent intake journal can identify acknowledged requests that never reached the warehouse. Wait for the journal to confirm the entry in a separate approved failure domain before issuing a receipt. If it cannot confirm, pause acceptance. If no second location is permitted, renegotiate the regional-loss promise before launch.

A thirty-minute recovery starting at 16.52 would still miss the courier by twenty-two minutes. The depot needs a manual route it can use as soon as the region fails. The operator quotes the same key and checks for a pending reservation before taking any further action.

### 3. A catalogue operator considers owning inference

A distributor normalises public product descriptions into a controlled vocabulary. Each record must preserve units, identifiers and compatibility exclusions. The next catalogue closes six hours after the nightly delivery. Business teams can defer ambiguous entries to the next edition. They cannot accept an incorrect conversion of millimetres into inches. A rules engine handles exact matches first. The volumes below cover only the remaining work.

The operator starts at a million records per thirty days and wants to understand a possible twelvefold expansion. The data owner permits global processing. For a consistent starting point, compare a managed gpt-oss-120b endpoint with a proposed installation of the same open-weight family. Google Cloud lists standard input and output prices separately.[^17] Its model card lists a global endpoint and Standard PayGo, with no Provisioned Throughput for this model.[^18] The card also indicates batch support, while the open-model batch guide excludes the global endpoint.[^19] Until the operator demonstrates an eligible route, use ordinary requests from its own queue and exclude the advertised batch discount.

The self-hosted candidate is a Compute Engine g4-standard-48 in Iowa. The published rate covers a virtual machine with one NVIDIA RTX PRO 6000 GPU.[^20] The hardware documentation specifies 96 GB of GPU memory and the zone table includes G4 in us-central1-b.[^21][^22] A zone listing is no assurance of available stock. A model that fits in memory still has to accommodate the runtime, working buffers and the attention state of concurrent sequences.

![Two candidate inference routes share one input manifest and one acceptance test. No speed or quality equivalence is assumed.](exhibits/08.svg)

Run both candidates against the same frozen manifest. Pin the weight revision where possible, record quantisation, tokeniser, prompt template, decoding settings and runtime, and note anything the provider does not disclose. Require the same field checks and blinded review. Identical model names can conceal different output distributions. A smaller model that passes those tests deserves a separate comparison.

Group work by estimated length and deadline. Let the scheduler admit new sequences as earlier ones finish. A fuller batch can share work efficiently but may leave a short request waiting behind a long prompt. The PagedAttention research illustrates why management of the growing key–value cache matters to the number of sequences a server can carry.[^23] Its reported speed-ups belong to its experimental configurations. They do not estimate performance on this machine.

Scale on outstanding token work and time remaining, with a measured allowance for obtaining a machine, loading weights and warming the runtime. Reserve a base pool only after establishing a dependable minimum load or a cost of missed delivery that warrants it. If capacity is lost, finish validated partitions, resume from the manifest and route eligible overflow to a tested supplier. Keep a per-record version check at import so a late partition cannot overwrite a newer catalogue.

At twelve million records a month and 1.05 attempts per record, the pool would need to average 4.86 attempts a second if it can run continuously. The catalogue closes six hours after each delivery. To finish in that window the pool must sustain **19.44 attempts a second**, even before allowing for downtime. The lower rate would be enough only if the distributor could spread the work over the whole day.

Fine-tuning becomes a candidate when a stable class of errors survives better source data, deterministic checks and prompt changes, and when the firm owns enough representative, adjudicated examples. Compare the reduction in correction work on a later, untouched catalogue with labelling, training, evaluation and repeated release costs. Training from scratch would require a much stronger case for proprietary capability, data rights and sustained demand. A frequently changing list of valid products belongs in the catalogue.

## Finding the missing minutes

Ask an operator to investigate one slow task using a single identifier. At the client, record submission, first useful content and completion. At the gateway, record admission and rejection. At the queue, measure time from eligibility to claim, including time spent waiting for a tenant’s share. At the model boundary, distinguish time to first token (TTFT) from subsequent generation. At the warehouse, record the time of commit separately from the time at which the caller learnt of it.

Measure generated tokens per second over the generation interval, stating whether the first token is excluded. Report aggregate throughput separately from the rate seen by one user. A server can complete more tokens per second across a batch while each individual waits longer. If a remote API gives no internal timings, its observed TTFT includes network and supplier queuing. Label that interval honestly. An application trace cannot locate a bottleneck inside a provider it cannot see.

![One synthetic trace identifies the largest wait. A diagnostic guide distinguishes queueing, retrieval, first-token delay, decoding and confirmation.](exhibits/09.svg)

In the illustrated trace, reducing four seconds of generation by half saves two seconds. Removing half of the twelve-second queue saves six. This comparison works because the spans are sequential. For parallel calls, follow the path that determined completion. Adding the 95th percentiles of individual services constructs a request that may never have occurred.

Track the median, 95th and 99th percentiles of total latency by task class, input band, tenant and release. Include the count of timeouts and cancellations beside the distribution. A dashboard of completed requests alone can appear to improve when the slowest customers give up. Monitor failure rates by cause, queue age, connection pools, CPU, GPU memory pressure, cache eviction and the provider’s remaining quota. Compare offered traffic with admitted traffic and completed work. A quiet downstream service may be starved by a failing gateway.

### Decide what will wake somebody up

A service-level indicator (SLI) needs a population and a definition of a good event. A service-level objective (SLO) sets the target over a window.[^24] Suppose the depot requires 99.5 per cent of valid, authorised reservation intents to receive a definitive warehouse decision within sixty seconds over twenty-eight days. Start the clock at the gateway on final authorised submission, after any required approval. Deduplicate repeated clicks using the operation key. Include overload rejections and unresolved timeouts. Count a correct out-of-stock response as a timely decision. Track time from the first proposal separately and count abandoned reviews in the wider measure of how many requested parts were secured before collection.

At 20,000 eligible intents, the allowance is 100 late or missing decisions. A rapid loss of that allowance in both a short and a longer observation window warrants a page. A slow deterioration can be scheduled for investigation.[^25] An unauthorised disclosure or confirmed duplicate movement triggers immediate containment under a separate rule. No volume of fast responses compensates for it.

For quality, sample by release, site and consequence. Deliberately oversample uncommon failures and weight results back to the production mix when estimating an overall rate. Record uncertainty and disagreements between reviewers. Check the evidence for each answer, the result of each action, missing fields, safe refusals and unnecessary escalation. Find out whether a qualified person received escalated cases in time. Follow up after the deadline to capture corrections and reversals. At the end of the observation window, count unresolved cases as unsuccessful.

Start load tests with synthetic or suitably cleared data, isolated downstream systems and a hard spend limit. Replay normal arrivals, then bursts, long inputs and one tenant flooding a shared queue. Increase traffic in steps, stopping on protected limits for queue age, spend, errors or impact on neighbouring tenants. Inject a lost acknowledgement and a model outage. Measure the drain after traffic falls. A service that survives a ten-minute spike but needs all afternoon to catch up has failed the afternoon shift.

## What does a successful record cost?

A metered API charges the catalogue operator for input and output tokens. A provisioned service, where available, commits the buyer to a level of spending in exchange for defined capacity. A self-hosted pool gives the operator control over scheduling and leaves it paying for idle time. Before reserving capacity, ask what happens above the agreed limit, which model revisions qualify and whether unused capacity can move. Check separately whether a price commitment guarantees access to the hardware.

Use a common unit for all three. A successful record is a unique eligible submission that reaches the correct catalogue edition before close, passes the field and provenance checks and survives the agreed correction window. Count a repaired record once. Charge for every unsuccessful attempt, rejected result, review and idle hour. Report the share completed as well as the cost per success, so that dropping difficult records cannot quietly improve the business case.

**Cost per successful record equals the total cost attributable to the cohort divided by its verified successes.** Fix the cohort by submission date and allow the same time for corrections on both routes. While results are still pending, show a provisional figure and the number unresolved. Reconcile usage records with invoices and allocate shared capacity by a declared rule. For example, charge a team for the minimum pool it requires overnight and divide incremental hours by measured occupancy.

### A worked comparison in US dollars

The public price inputs checked on 28 December 2026 are US$0.09 per million billed input tokens and US$0.36 per million billed output tokens for standard managed gpt-oss-120b, and US$4.49993 an hour for the on-demand g4-standard-48 in us-central1, Iowa.[^17][^20] This comparison assumes the catalogue is eligible for global processing. It excludes discounts, free allowances, tax and batch rates. Only the token and machine rates are public prices. All quantities and other costs below are assumptions for a thirty-day month.

For one million submissions, assume an average of 1.05 full-price attempts per record, including retries. Each attempt uses 2,000 billed input tokens and 500 billed output tokens. Input and output each cost US$0.00018, bringing the charge to US$0.00036 per attempt. Across 1.05 million attempts the bill is US$378. If failed calls usually stop early, substitute the actual metered totals.

For each million submissions, allow US$120 for application compute, US$40 for networking, US$20 for storage, US$80 for retrieval and US$10 for caching. Common operations add US$400 a month. Reviewers spend two minutes on each of 5,000 records at US$36 an hour, or US$6,000. With 980,000 eventual successes, the managed total of US$7,048 comes to **US$7.19 per thousand successes**.

Replace the US$378 with 720 hours of one VM, including idle time, and a further US$1,200 for disk and additional operations. The result is US$11,109.95, or **US$11.34 per thousand successes**. This is an optimistic test of the self-hosted proposition. It assumes one machine suffices, the same review burden and quality, identical common costs and no extra charge for standby. It excludes migration and the financial consequences of erroneous entries. Include both in a funding decision.

The comparison below averages the work over all 720 hours of the month. For six hours of processing each night, multiply the required rates by four.

![A continuous single-VM comparison crosses at 11.75 million monthly records. A small change in review demand matters more than doubling output length.](exhibits/10.svg)

### Break-even is a capacity test

The VM bill alone would buy 8,999,860 managed **attempts**. Include the extra US$1,200 for disk and operations, then divide by the managed cost of US$0.000378 per submitted record, including retries. The two options break even at about 11.75 million **submissions** a month.

To reach that point, one machine would have to sustain 4.76 attempts a second around the clock, processing about 9,516 input tokens and generating 2,379 output tokens each second on average. The price tells us how fast the machine would have to be. We have no benchmark showing that it can keep up.

At twelve million submissions the theoretical saving on one machine is just US$96.05 a month. Paying for a second machine throughout moves break-even to 20.32 million submissions even if operating overhead stays fixed. The catalogue operator has only six hours each night, so price the pool for its billed hours, including warm-up, and test whether enough machines can be obtained together. Four machines for six hours cost the same in bare machine time as one for twenty-four. That arithmetic says nothing about availability at midnight.

For a bursty service, build the comparison again using billed pool-hours from a replay of the arrival trace. Divide required work by the sustainable rate per machine at the target latency, round the machine count up for each interval and allow for warm-up and failure. Recalculate at each step in pool size. If another machine is always needed before its predecessor earns back its cost, self-hosting may never break even.

Reviewers face the same six-hour deadline. At twelve million submissions, sending 0.5 per cent for review takes 2,000 hours a month. Spread that work evenly over thirty nights and at least twelve people must be on duty together, even before breaks or late arrivals. If the firm has six, negotiating earlier access to the files may be worth more than a discount on compute.

The economics are especially sensitive to exceptions. At one million records, doubling output length adds US$189 to the managed bill. Sending another 0.1 percentage point of submissions for review adds US$1,200 on either route. At twelve million, just 81 additional two-minute reviews on the self-hosted route would erase its theoretical saving. Investigate which fields cause review and whether a deterministic check can settle them safely. Removing review without measuring escaped defects would merely move the bill to the customer.

## When a second cloud earns its place

For the publisher, the edge and a specialist model provider already create a dependency across organisational boundaries. Adding an identical web application elsewhere would leave both installations waiting for the same model. For the maintenance network, a second inference provider might still leave one warehouse register and one identity service. Draw the path of a reservation during an outage before describing either arrangement as resilient.

A single cloud is a sensible baseline when processing locations, hardware and operational cover fit. A primary cloud with a specialist supplier can be justified by a particular model, access to GPUs or TPUs, a commercial constraint or proximity to users. An independently recoverable second platform earns its cost when the loss avoided during a specific failure exceeds the recurring cost of keeping the alternative current and the business can actually switch.

![Three cloud strategies address different constraints. The decisive evidence is what still works when a dependency is removed.](exhibits/11.svg)

A region label needs careful reading. Amazon Bedrock distinguishes geographic cross-Region inference profiles from global profiles. Their sets of possible destinations differ.[^26] Google Cloud’s endpoint guidance cautions against using a global endpoint where processing location must be controlled.[^27] A service name in an architecture diagram settles neither question. Record the permitted destinations for each data class, check the actual model and feature, and prevent routing outside the approved set even during an incident.

Count the bytes in both directions, especially document transfers, embeddings, replicated objects, telemetry and repeated attempts. Price them at the contracted rates for the actual region pair. Time the extra authentication exchanges and network hops at the tail. Assign someone to maintain the second identity policy, rotate credentials, test restores and investigate requests spanning two support organisations. A credible alternative can improve negotiating power, but only if the cost and time to exercise it are known.

Preserve options at a few deliberate seams. Retain original documents and versioned manifests in an exportable format. Give tools explicit schemas and stable operation keys. Carry one trace identifier across providers. Keep a test set for refusal behaviour, structured outputs, token accounting, cancellation and partial streams. A common API shape can conceal differences in all five. For a failover drill, remove access to the primary, verify the secondary under load, then practise returning control without accepting writes in both places.

## What evidence releases the next investment?

A useful investment review asks each team to bring something another person can inspect. The product owner brings examples of correct and unacceptable outcomes. The platform lead brings a trace, a capacity test and a restore log. The security owner brings evidence of refusal after revocation. Finance brings an invoice reconciled to completed work. Where one of these is missing, restrict the promise the product makes.

![Four stages of investment pair evidence for release with a named decision maker and a reason to stop.](exhibits/12.svg)

During a proof of concept, compare with the simplest workable alternative on the same withheld cases. In the depot that might be a serial-number lookup and a document link. Agree the minimum useful gain and maximum tolerated errors before reviewing results. If the model adds no material value, keep the lookup.

In a pilot, let named users investigate real work within approved data boundaries. Keep material changes in shadow mode. Have an independent operator compare proposed actions with actual warehouse outcomes. Record both the extra time spent reviewing poor proposals and the time saved on straightforward searches. Stop if access boundaries fail or if the comparison cannot distinguish improvement from case selection.

For controlled production, admit one site and a bounded class of writes. Practise losing a response after commit and recovering from a backup. Set a spending ceiling, an on-call rota and a switch that disables writes while preserving status and reconciliation. Roll back the application, prompt, model route and index as a tested combination. A software rollback cannot undo a physical dispatch. Outstanding commitments remain on the register until accounted for.

Expand only after observing a complete operating cycle, including peak load, corrections and a recovery exercise. Recheck that support cover and exception capacity grow with volume. A breach of a critical permission should halt the affected route immediately. Repeated misses of the agreed service or cost threshold should return traffic to the last supportable level while the cause is examined.

Back at the depot, the planner reopens the application. She should be able to check the first order without placing a second one. If the warehouse confirmed reservation R17 at 16.53, show her the reference, the depot and the time. Tell her separately whether the seal is ready for collection. If the outcome is still unknown, show her who is checking it and how to reach them before the courier leaves.

That is the test I would put to a team asking for its next round of infrastructure funding. Interrupt one real piece of work at the most inconvenient moment. Then ask the person on the next shift to finish it.

## Research scope and limitations

This is an independent architectural analysis prepared for DOGITECT Insights. Public documents were checked on 28 December 2026. The two incident accounts describe particular systems and periods. They provide evidence of mechanisms, without establishing how often AI projects fail. The research papers support specific design questions within their experimental settings. The three cases, opening and closing scenes, traces, operational thresholds and cost assumptions are illustrative. They contain no customer data. No deployment, load test, supplier quotation or model comparison was conducted.

The recommendations, including where to separate reads from writes and when to prefer a managed service, are the author’s judgements. Service documentation changes. Before committing to a route, confirm contractual data handling, account eligibility, quota, capacity, model lifecycle and current regional pricing. The cost calculations hold quality constant to isolate the arithmetic. A production decision requires evidence that this assumption survives the change of runtime.

## Notes and sources

[^1]: Anthropic, [A postmortem of three recent issues](https://www.anthropic.com/research/a-postmortem-of-three-recent-issues), 17 September 2025. The routing figures refer to Sonnet 4 requests during the specified incident.

[^2]: Google Cloud, [Configure request timeout for services](https://docs.cloud.google.com/run/docs/configuring/request-timeout). Cloud Run service requests and container behaviour following a timeout.

[^3]: Cloudflare, [Workers limits](https://developers.cloudflare.com/workers/platform/limits/). The memory allowance applies to the isolate, including concurrent work.

[^4]: Google Cloud, [Run GPUs in GKE Standard node pools](https://docs.cloud.google.com/kubernetes-engine/docs/how-to/gpus). Node placement and scheduling constraints.

[^5]: AWS Prescriptive Guidance, [Transactional outbox pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html). Atomic persistence, subsequent publication and duplicate delivery.

[^6]: Cloudflare, [Queues delivery guarantees](https://developers.cloudflare.com/queues/reference/delivery-guarantees/). Default delivery semantics.

[^7]: Amazon Builders’ Library, [Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/). Caller-supplied identifiers, late arrivals and changed intent.

[^8]: Patrick Lewis and colleagues, [Retrieval-augmented generation for knowledge-intensive NLP tasks](https://arxiv.org/abs/2005.11401), 2020. The paper describes the retrieval and generation approach.

[^9]: Nelson F. Liu and colleagues, [Lost in the middle](https://arxiv.org/abs/2307.03172), 2023 preprint. Evidence on the position of relevant information in long contexts.

[^10]: National Institute of Standards and Technology, [Zero trust architecture](https://csrc.nist.gov/pubs/sp/800/207/final), Special Publication 800-207, August 2020.

[^11]: OWASP GenAI Security Project, [LLM01:2025 Prompt injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/). Indirect instructions, privilege boundaries and approval.

[^12]: Google Cloud Architecture Center, [Disaster recovery planning guide](https://docs.cloud.google.com/architecture/dr-scenarios-planning-guide). Recovery objectives and their cost implications.

[^13]: OpenAI, [API, ChatGPT and Sora facing issues](https://status.openai.com/incidents/01JMYB483C404VMPCW726E8MET/write-up). Incident on 11 December 2024, including the control-plane dependency during recovery.

[^14]: Cloudflare, [D1 limits](https://developers.cloudflare.com/d1/platform/limits/). Per-database limits and single-threaded execution. The cited storage figure is for Workers Paid.

[^15]: Cloudflare, [D1 database methods](https://developers.cloudflare.com/d1/worker-api/d1-database/). Transaction semantics of the batch method.

[^16]: AWS, [How the User Store works](https://docs.aws.amazon.com/amazonq/latest/qbusiness-ug/principal-store-hiw.html). Amazon Q Business connector crawls and changes to document permissions.

[^17]: Google Cloud, [Partner models pricing](https://cloud.google.com/model-garden/partner-models/pricing). OpenAI gpt-oss-120b, standard input and output per million tokens in US dollars, checked 28 December 2026.

[^18]: Google Cloud, [OpenAI gpt-oss 120B](https://docs.cloud.google.com/gemini/platform/models/maas/openai/gpt-oss-120b). Model ID gpt-oss-120b-maas, endpoint, consumption options and machine learning processing information.

[^19]: Google Cloud, [Batch predictions](https://docs.cloud.google.com/gemini/platform/models/maas/capabilities/batch-prediction?hl=en). The open-model endpoint restriction is why the comparison excludes batch pricing.

[^20]: Google Cloud, [Accelerator-optimised pricing](https://cloud.google.com/products/compute/pricing/accelerator-optimized). G4 Standard, g4-standard-48, Iowa, on-demand US dollars per hour, checked 28 December 2026.

[^21]: Google Cloud, [GPU machines in the accelerator-optimised machine family](https://docs.cloud.google.com/compute/docs/accelerator-optimized-machines). G4 GPU type and memory specification.

[^22]: Google Cloud, [GPU locations](https://docs.cloud.google.com/compute/docs/regions-zones/gpu-regions-zones). Zone support for G4 in Iowa, checked 28 December 2026.

[^23]: Woosuk Kwon and colleagues, [Efficient memory management for large language model serving with PagedAttention](https://arxiv.org/abs/2309.06180), 2023. Key–value memory allocation and batching.

[^24]: Google, The Site Reliability Workbook, [Implementing SLOs](https://sre.google/workbook/implementing-slos/), chapter 2. Event-based service indicators and objectives.

[^25]: Google, The Site Reliability Workbook, [Alerting on SLOs](https://sre.google/workbook/alerting-on-slos/), chapter 5. Error budget consumption over multiple windows.

[^26]: AWS, [Route model inference requests across AWS Regions](https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html). Amazon Bedrock geographic and global routing options.

[^27]: Google Cloud, [Deployments and endpoints](https://docs.cloud.google.com/gemini/platform/resources/locations). Processing-location limitations of a global endpoint.
