// Copyright 2027 Leon Xia. MIT License.

// Opening passages and executive summaries from the December 2026 report editions.
export interface Excerpt {
  readonly introduction: readonly string[];
  readonly summary: readonly string[];
  readonly note?: string;
}

export const EXCERPTS: Readonly<Record<string, Excerpt>> = {
  'ai-customer-service': {
    introduction: [
      'A person in the United States received a demand for a debt they said they did not owe. They tried to telephone the company. The system asked for account details. They tried the online chat. It kept directing them to log in. The very fact they needed the company to understand was that they had no account.',
      'We know this much from a complaint filed in 2020 and later published by the US Consumer Financial Protection Bureau. We do not know whether the debt was valid or what eventually happened. We can, however, identify the design decision that would have mattered most to the person holding the letter. Could anybody take responsibility for a disputed notice before the person had proved they were a customer?',
      'A better language model could have made the request to log in sound more considerate. A better service would have offered a safe route for a non-customer to lodge a dispute, without disclosing anybody else’s account details. Someone with the authority to investigate would then have owed the caller a response.',
      'The most valuable thing an AI support system can remember is what the organisation still owes the person who contacted it. That obligation can outlast a conversation, a shift, a repair appointment and sometimes the relationship with the customer. It should determine what the system asks, what it may do and when the business can count a problem as solved.',
    ],
    summary: [
      'In building regional technical support operations and the channels through which customers reached them, I learnt to look closely at the moment a case changed hands. A surprising amount of the value of a good investigation can disappear there. Someone has already ruled out a cause, obtained permission or promised a call. The next person sees a transcript and has to work out which parts of it still matter.',
      'I would start an AI investment at that handover. Give advisers and automated workers the same authorised evidence, preserve the customer’s objective across channels and require the receiving team to accept the outstanding decision. Then give the system narrow powers to act where the result can be checked independently. This creates a useful service even for the customers who want to speak to a person from the outset.',
      'The commercial test is the cost of resolving a distinct problem to an agreed standard. Count the customer who gave up. In the illustrative model, when fewer customers return after an incorrect closure, repeat contact falls and each verified fix appears cheaper. The centre also leaves 1,872 more problems unsolved each month. No change in the accuracy of the AI is required to produce that result.',
    ],
    note: 'US Consumer Financial Protection Bureau, Chatbots in consumer finance, 6 June 2023. See the discussion of chatbot types and ‘Failure to provide meaningful customer assistance’, note 39, complaint 3714611, 24 June 2020. One person’s account, without a finding on the underlying debt.',
  },
  'ai-native-cloud': {
    introduction: [
      'At 16.52 a maintenance planner has eight minutes to reserve the last compatible pump seal before the courier leaves. The assistant reads the service bulletin, checks the serial number and finds the part. The planner clicks Reserve. The screen goes blank.',
      'In the demonstration, this was where the audience applauded. Finding the right seal in a folder of poorly scanned bulletins had taken seconds. Now the planner has a less impressive question to ask. If she clicks again, will she make a second reservation?',
      'Imagine three people looking into this hypothetical incident. The model engineer can reproduce the correct part number. The cloud engineer can show that the application is healthy. The warehouse manager can see that the stock count has fallen by one. None of them can yet say whose order took the last seal.',
      'The most valuable change to the design might be a reference number the warehouse can receive twice and act on once.',
    ],
    summary: [
      'In a trial, the buyer judges a sample of answers. Once the service goes live, the business has a continuing obligation to everyone whose work it accepts. Design around the point at which the business makes a promise. Decide what evidence will discharge it, how long that evidence can take to arrive and what the organisation will spend to obtain it. These decisions narrow the field of credible cloud architectures surprisingly quickly.',
      'For the planner, a search can be abandoned. A reservation has to be accounted for even when the browser disappears. The two activities can share a screen, an application and a model. They need different rules for recovery. A small team can often implement that distinction with one database and a background process.',
      'For a cloud director, the practical consequence is to ask for a demonstration of interrupted work before buying additional capacity. Kill the process just after the warehouse accepts the request. Revoke the planner’s access while a document is in the cache. Hold back a model response until the courier has gone. Watch what the next operator can establish without guessing.',
      'For the investment committee, the same discipline changes the economics. In the illustrative catalogue operation examined here, one million records incur US$378 in model charges. An increase in the proportion sent for review from 0.5 to 0.6 per cent costs another US$1,200. A decision about GPU ownership turns on whether the proposed service can sustain the required rate of correct, timely work, including its effect on the people checking it.',
    ],
  },
  'ai-employees': {
    introduction: [
      'A supplier to the city of Richmond, Virginia, spotted a duplicate payment of US$22,841.28 and gave the city credit for it. There was a catch. Public Utilities had paid twice. The supplier had set the credit against an invoice for Information Technology. Public Utilities learnt of the mistake when the city auditor made enquiries.',
      'Imagine asking an AI assistant whether the money had been recovered. A search of the supplier’s account might produce a reassuring answer, complete with a reference to the credit. Ask the same question of the department that paid twice and the answer changes.',
      'The difference between those answers is a useful place to start designing an AI employee.',
    ],
    summary: [
      'An AI agent becomes a digital worker when a business can assign it a recurring duty, leave it to pursue a case within defined limits and tell, independently, whether it delivered. That duty survives an interruption, a change of shift and a request for more evidence. A named person remains answerable for the process. The worker may have very little discretion to act.',
      'For an executive deciding where to invest, three judgements matter.',
      'Choose the unit of work before choosing the model. In Richmond, locating a credit, recovering money and putting the right department’s accounts in order are different achievements. Each needs its own evidence. A team paid to find credits can do an excellent job while leaving the costliest part of the work to somebody else.',
      'Give the worker a duty to follow up before giving it wider powers. A service that keeps an unresolved case alive, obtains a missing receipt and returns it to the right accountant can be useful without permission to move a penny. The ability to wait safely is an underappreciated form of autonomy.',
      'Price the attention the system still needs. In the illustrative calculation below, the cost of an accepted case falls from £4.00 to £3.47. The firm nevertheless commits an extra £10,000 a month to technology and oversight. Whether that is a good bargain depends on what it can do with the hours released and how many cases can go wrong together.',
    ],
    note: 'Office of the City Auditor, Richmond, Virginia, Continuous Monitoring — Duplicate Payments, 11 May 2026, OCA 2026-09, pp. 1–3, especially footnote 3. Targeted review of selected financial years 2024 and 2025 payments. The 204 follow-ups were selected from 5,249 matches. The results cannot estimate a citywide duplicate rate.',
  },
};
