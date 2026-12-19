'use client'

import { useCallback, useMemo, useState, useEffect, useRef, useSyncExternalStore } from 'react'
import { Mascot } from '@/components/mascots/mascot'
import { codeTokens, outputMatches, readDrafts } from './code-workshop-model'
import { Play, Terminal, ChevronDown, Copy, Maximize2, Minimize2, RotateCcw, BookOpen } from 'lucide-react'

const LANGUAGES = [
  { key: 'c', label: 'C' },
  { key: 'cpp', label: 'C++' },
  { key: 'python', label: 'Python' },
  { key: 'java', label: 'Java' },
  { key: 'javascript', label: 'JavaScript' },
] as const

type LangKey = (typeof LANGUAGES)[number]['key']

const STARTER_CODE: Record<LangKey, string> = {
  c: `#include <stdio.h>

int main() {
    printf("Hello, Lernio!\\n");
    return 0;
}`,
  cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello, Lernio!" << endl;
    return 0;
}`,
  python: `print("Hello, Lernio!")`,
  java: `class Main {
    public static void main(String[] args) {
        System.out.println("Hello, Lernio!");
    }
}`,
  javascript: `console.log("Hello, Lernio!");`,
}

interface CodeExample {
  name: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  description: string
  code: Record<LangKey, string>
  expected?: string
  topic?: string
}

const EXAMPLES: CodeExample[] = [
  {
    name: 'FizzBuzz',
    topic: 'Branching & loops',
    expected: Array.from({ length: 20 }, (_, i) => { const n = i + 1; return n % 15 === 0 ? 'FizzBuzz' : n % 3 === 0 ? 'Fizz' : n % 5 === 0 ? 'Buzz' : String(n) }).join('\n'),
    difficulty: 'Easy',
    description: 'Print 1-20. Replace multiples of 3 with "Fizz", 5 with "Buzz", both with "FizzBuzz".',
    code: {
      c: `#include <stdio.h>

int main() {
    for (int i = 1; i <= 20; i++) {
        if (i % 15 == 0) printf("FizzBuzz\\n");
        else if (i % 3 == 0) printf("Fizz\\n");
        else if (i % 5 == 0) printf("Buzz\\n");
        else printf("%d\\n", i);
    }
    return 0;
}`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    for (int i = 1; i <= 20; i++) {
        if (i % 15 == 0) cout << "FizzBuzz" << endl;
        else if (i % 3 == 0) cout << "Fizz" << endl;
        else if (i % 5 == 0) cout << "Buzz" << endl;
        else cout << i << endl;
    }
    return 0;
}`,
      python: `for i in range(1, 21):
    if i % 15 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)`,
      java: `class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 20; i++) {
            if (i % 15 == 0) System.out.println("FizzBuzz");
            else if (i % 3 == 0) System.out.println("Fizz");
            else if (i % 5 == 0) System.out.println("Buzz");
            else System.out.println(i);
        }
    }
}`,
      javascript: `for (let i = 1; i <= 20; i++) {
    if (i % 15 === 0) console.log("FizzBuzz");
    else if (i % 3 === 0) console.log("Fizz");
    else if (i % 5 === 0) console.log("Buzz");
    else console.log(i);
}`,
    },
  },
  {
    name: 'Factorial',
    expected: '5! = 120',
    topic: 'Loop accumulators',
    difficulty: 'Easy',
    description: 'Calculate the factorial of 5 (5! = 120) using a loop.',
    code: {
      c: `#include <stdio.h>

int main() {
    int n = 5, fact = 1;
    for (int i = 1; i <= n; i++) {
        fact *= i;
    }
    printf("%d! = %d\\n", n, fact);
    return 0;
}`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    int n = 5, fact = 1;
    for (int i = 1; i <= n; i++) fact *= i;
    cout << n << "! = " << fact << endl;
    return 0;
}`,
      python: `n = 5
fact = 1
for i in range(1, n + 1):
    fact *= i
print(f"{n}! = {fact}")`,
      java: `class Main {
    public static void main(String[] args) {
        int n = 5, fact = 1;
        for (int i = 1; i <= n; i++) fact *= i;
        System.out.println(n + "! = " + fact);
    }
}`,
      javascript: `const n = 5;
let fact = 1;
for (let i = 1; i <= n; i++) fact *= i;
console.log(n + "! = " + fact);`,
    },
  },
  {
    name: 'Prime Check',
    difficulty: 'Medium',
    description: 'Check if a number is prime. Test with 17 and 18.',
    code: {
      c: `#include <stdio.h>
#include <stdbool.h>

bool isPrime(int n) {
    if (n < 2) return false;
    for (int i = 2; i * i <= n; i++) {
        if (n % i == 0) return false;
    }
    return true;
}

int main() {
    int nums[] = {17, 18};
    for (int i = 0; i < 2; i++) {
        printf("%d is %s\\n", nums[i], isPrime(nums[i]) ? "prime" : "not prime");
    }
    return 0;
}`,
      cpp: `#include <iostream>
using namespace std;

bool isPrime(int n) {
    if (n < 2) return false;
    for (int i = 2; i * i <= n; i++)
        if (n % i == 0) return false;
    return true;
}

int main() {
    int nums[] = {17, 18};
    for (int n : nums)
        cout << n << " is " << (isPrime(n) ? "prime" : "not prime") << endl;
    return 0;
}`,
      python: `def is_prime(n):
    if n < 2:
        return False
    for i in range(2, int(n**0.5) + 1):
        if n % i == 0:
            return False
    return True

for n in [17, 18]:
    print(f"{n} is {'prime' if is_prime(n) else 'not prime'}")`,
      java: `class Main {
    static boolean isPrime(int n) {
        if (n < 2) return false;
        for (int i = 2; i * i <= n; i++)
            if (n % i == 0) return false;
        return true;
    }
    public static void main(String[] args) {
        int[] nums = {17, 18};
        for (int n : nums)
            System.out.println(n + " is " + (isPrime(n) ? "prime" : "not prime"));
    }
}`,
      javascript: `function isPrime(n) {
    if (n < 2) return false;
    for (let i = 2; i * i <= n; i++) {
        if (n % i === 0) return false;
    }
    return true;
}

[17, 18].forEach(n => {
    console.log(n + " is " + (isPrime(n) ? "prime" : "not prime"));
});`,
    },
  },
  {
    name: 'Reverse String',
    difficulty: 'Easy',
    description: 'Reverse a string without using built-in reverse functions.',
    code: {
      c: `#include <stdio.h>
#include <string.h>

int main() {
    char str[] = "Lernio";
    int len = strlen(str);
    for (int i = 0; i < len / 2; i++) {
        char temp = str[i];
        str[i] = str[len - 1 - i];
        str[len - 1 - i] = temp;
    }
    printf("Reversed: %s\\n", str);
    return 0;
}`,
      cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string str = "Lernio";
    int n = str.length();
    for (int i = 0; i < n / 2; i++) {
        swap(str[i], str[n - 1 - i]);
    }
    cout << "Reversed: " << str << endl;
    return 0;
}`,
      python: `text = "Lernio"
reversed_text = ""
for char in text:
    reversed_text = char + reversed_text
print(f"Reversed: {reversed_text}")`,
      java: `class Main {
    public static void main(String[] args) {
        String str = "Lernio";
        char[] chars = str.toCharArray();
        int n = chars.length;
        for (int i = 0; i < n / 2; i++) {
            char temp = chars[i];
            chars[i] = chars[n - 1 - i];
            chars[n - 1 - i] = temp;
        }
        System.out.println("Reversed: " + new String(chars));
    }
}`,
      javascript: `const str = "Lernio";
let reversed = "";
for (let i = str.length - 1; i >= 0; i--) {
    reversed += str[i];
}
console.log("Reversed: " + reversed);`,
    },
  },
  {
    name: 'Array Sum & Average',
    difficulty: 'Easy',
    description: 'Calculate the sum and average of an array of numbers.',
    code: {
      c: `#include <stdio.h>

int main() {
    int arr[] = {1, 2, 3, 4, 5};
    int n = sizeof(arr) / sizeof(arr[0]);
    int sum = 0;
    for (int i = 0; i < n; i++) sum += arr[i];
    float avg = (float)sum / n;
    printf("Sum: %d\\n", sum);
    printf("Average: %.2f\\n", avg);
    return 0;
}`,
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> arr = {1, 2, 3, 4, 5};
    int sum = 0;
    for (int n : arr) sum += n;
    float avg = (float)sum / arr.size();
    cout << "Sum: " << sum << endl;
    cout << "Average: " << avg << endl;
    return 0;
}`,
      python: `arr = [1, 2, 3, 4, 5]
total = sum(arr)
avg = total / len(arr)
print(f"Sum: {total}")
print(f"Average: {avg}")`,
      java: `class Main {
    public static void main(String[] args) {
        int[] arr = {1, 2, 3, 4, 5};
        int sum = 0;
        for (int n : arr) sum += n;
        double avg = (double) sum / arr.length;
        System.out.println("Sum: " + sum);
        System.out.println("Average: " + avg);
    }
}`,
      javascript: `const arr = [1, 2, 3, 4, 5];
const sum = arr.reduce((a, b) => a + b, 0);
const avg = sum / arr.length;
console.log("Sum: " + sum);
console.log("Average: " + avg);`,
    },
  },
  {
    name: 'Bubble Sort',
    difficulty: 'Medium',
    description: 'Sort an array using bubble sort algorithm.',
    code: {
      c: `#include <stdio.h>

void bubbleSort(int arr[], int n) {
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                int temp = arr[j];
                arr[j] = arr[j + 1];
                arr[j + 1] = temp;
            }
        }
    }
}

int main() {
    int arr[] = {64, 34, 25, 12, 22, 11, 90};
    int n = sizeof(arr) / sizeof(arr[0]);
    bubbleSort(arr, n);
    printf("Sorted: ");
    for (int i = 0; i < n; i++) printf("%d ", arr[i]);
    printf("\\n");
    return 0;
}`,
      cpp: `#include <iostream>
#include <vector>
using namespace std;

void bubbleSort(vector<int>& arr) {
    int n = arr.size();
    for (int i = 0; i < n - 1; i++)
        for (int j = 0; j < n - i - 1; j++)
            if (arr[j] > arr[j + 1])
                swap(arr[j], arr[j + 1]);
}

int main() {
    vector<int> arr = {64, 34, 25, 12, 22, 11, 90};
    bubbleSort(arr);
    cout << "Sorted: ";
    for (int n : arr) cout << n << " ";
    cout << endl;
    return 0;
}`,
      python: `def bubble_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        for j in range(n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]

arr = [64, 34, 25, 12, 22, 11, 90]
bubble_sort(arr)
print("Sorted:", arr)`,
      java: `class Main {
    static void bubbleSort(int[] arr) {
        int n = arr.length;
        for (int i = 0; i < n - 1; i++)
            for (int j = 0; j < n - i - 1; j++)
                if (arr[j] > arr[j + 1]) {
                    int temp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = temp;
                }
    }
    public static void main(String[] args) {
        int[] arr = {64, 34, 25, 12, 22, 11, 90};
        bubbleSort(arr);
        System.out.print("Sorted: ");
        for (int n : arr) System.out.print(n + " ");
        System.out.println();
    }
}`,
      javascript: `function bubbleSort(arr) {
    const n = arr.length;
    for (let i = 0; i < n - 1; i++) {
        for (let j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
            }
        }
    }
}

const arr = [64, 34, 25, 12, 22, 11, 90];
bubbleSort(arr);
console.log("Sorted: " + arr.join(" "));`,
    },
  },
  {
    name: 'Fibonacci Series',
    difficulty: 'Medium',
    description: 'Generate the first 10 Fibonacci numbers.',
    code: {
      c: `#include <stdio.h>

int main() {
    int n = 10, a = 0, b = 1;
    printf("Fibonacci: ");
    for (int i = 0; i < n; i++) {
        printf("%d ", a);
        int next = a + b;
        a = b;
        b = next;
    }
    printf("\\n");
    return 0;
}`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    int n = 10, a = 0, b = 1;
    cout << "Fibonacci: ";
    for (int i = 0; i < n; i++) {
        cout << a << " ";
        int next = a + b;
        a = b;
        b = next;
    }
    cout << endl;
    return 0;
}`,
      python: `n = 10
a, b = 0, 1
print("Fibonacci:", end=" ")
for i in range(n):
    print(a, end=" ")
    a, b = b, a + b
print()`,
      java: `class Main {
    public static void main(String[] args) {
        int n = 10, a = 0, b = 1;
        System.out.print("Fibonacci: ");
        for (int i = 0; i < n; i++) {
            System.out.print(a + " ");
            int next = a + b;
            a = b;
            b = next;
        }
        System.out.println();
    }
}`,
      javascript: `const n = 10;
let a = 0, b = 1;
const result = [];
for (let i = 0; i < n; i++) {
    result.push(a);
    [a, b] = [b, a + b];
}
console.log("Fibonacci: " + result.join(" "));`,
    },
  },
  {
    name: 'Palindrome Check',
    difficulty: 'Medium',
    description: 'Check if a string is a palindrome (reads same forwards and backwards).',
    code: {
      c: `#include <stdio.h>
#include <string.h>
#include <stdbool.h>
#include <ctype.h>

bool isPalindrome(char str[]) {
    int left = 0, right = strlen(str) - 1;
    while (left < right) {
        if (tolower(str[left]) != tolower(str[right]))
            return false;
        left++;
        right--;
    }
    return true;
}

int main() {
    char words[][20] = {"radar", "hello", "level"};
    for (int i = 0; i < 3; i++) {
        printf("\\"%s\\" is %s\\n", words[i], isPalindrome(words[i]) ? "a palindrome" : "not a palindrome");
    }
    return 0;
}`,
      cpp: `#include <iostream>
#include <string>
using namespace std;

bool isPalindrome(string str) {
    int left = 0, right = str.length() - 1;
    while (left < right) {
        if (tolower(str[left]) != tolower(str[right])) return false;
        left++; right--;
    }
    return true;
}

int main() {
    string words[] = {"radar", "hello", "level"};
    for (string w : words)
        cout << "\\"" << w << "\\" is " << (isPalindrome(w) ? "" : "not ") << "a palindrome" << endl;
    return 0;
}`,
      python: `def is_palindrome(s):
    s = s.lower()
    return s == s[::-1]

words = ["radar", "hello", "level"]
for w in words:
    print(f'"{w}" is {"a palindrome" if is_palindrome(w) else "not a palindrome"}')`,
      java: `class Main {
    static boolean isPalindrome(String str) {
        str = str.toLowerCase();
        int left = 0, right = str.length() - 1;
        while (left < right) {
            if (str.charAt(left) != str.charAt(right)) return false;
            left++; right--;
        }
        return true;
    }
    public static void main(String[] args) {
        String[] words = {"radar", "hello", "level"};
        for (String w : words)
            System.out.println("\\"" + w + "\\" is " + (isPalindrome(w) ? "a palindrome" : "not a palindrome"));
    }
}`,
      javascript: `function isPalindrome(str) {
    str = str.toLowerCase();
    let left = 0, right = str.length - 1;
    while (left < right) {
        if (str[left] !== str[right]) return false;
        left++; right--;
    }
    return true;
}

["radar", "hello", "level"].forEach(w => {
    console.log(w + " is " + (isPalindrome(w) ? "a palindrome" : "not a palindrome"));
});`,
    },
  },
]

type Result = { output: string; exitCode: number }

const draftChanged = 'lernio-code-draft-changed'
const emptyDrafts = () => ''
function subscribeDrafts(listener: () => void) {
  window.addEventListener('storage', listener)
  window.addEventListener(draftChanged, listener)
  return () => {
    window.removeEventListener('storage', listener)
    window.removeEventListener(draftChanged, listener)
  }
}

export function CodePlayground({ language = 'c', initialCode, studentId }: { language?: string; initialCode?: string; studentId?: string }) {
  const [lang, setLang] = useState<LangKey>(LANGUAGES.find(item => item.key === language)?.key ?? 'c')
  const [exercise, setExercise] = useState(-1)
  const [edits, setEdits] = useState<Record<string,string>>({})
  const [inputs, setInputs] = useState<Record<string,string>>({})
  const [result, setResult] = useState<Result | null>(null)
  const [running, setRunning] = useState(false)
  const [copyLabel, setCopyLabel] = useState('Copy')
  const [fullscreen, setFullscreen] = useState(false)
  const [showExamples, setShowExamples] = useState(false)
  const [showStdin, setShowStdin] = useState(false)
  const [saveStatus, setSaveStatus] = useState('')
  const highlight = useRef<HTMLPreElement>(null)
  const gutter = useRef<HTMLDivElement>(null)
  const storageKey = studentId ? JSON.stringify(['lernio.coding-draft.v1', studentId]) : null
  const read = useCallback(() => {
    try { return storageKey ? localStorage.getItem(storageKey) ?? '' : '' } catch { return '' }
  }, [storageKey])
  const rawDrafts = useSyncExternalStore(subscribeDrafts, read, emptyDrafts)
  const drafts = useMemo(() => readDrafts(rawDrafts), [rawDrafts])
  const editor = useRef<HTMLDivElement>(null)
  const request = useRef<AbortController | null>(null)
  const key = lang + '/' + exercise
  const current = EXAMPLES[exercise]
  const starter = current?.code[lang] ?? (lang === language ? initialCode : undefined) ?? STARTER_CODE[lang]
  const code = storageKey ? edits[key] ?? drafts[key]?.code ?? starter : edits[key] ?? starter
  const stdin = inputs[key] ?? ''
  const languageName = LANGUAGES.find(item => item.key === lang)?.label
  const tokens = useMemo(() => codeTokens(code, lang), [code, lang])
  const lineCount = code.split('\n').length

  function saveCode(value: string) {
    setEdits(previous => ({ ...previous, [key]: value }))
    if (!storageKey) return
    try {
      const latest = readDrafts(read())
      if (value === starter) delete latest[key]
      else latest[key] = { code: value, stdin: '' }
      localStorage.setItem(storageKey, JSON.stringify(latest))
      window.dispatchEvent(new Event(draftChanged))
      setSaveStatus('Saved on this browser')
    } catch { setSaveStatus('Browser storage unavailable. Copy your code before leaving.') }
  }

  useEffect(() => {
    function sync() { setFullscreen(document.fullscreenElement === editor.current) }
    document.addEventListener('fullscreenchange', sync)
    return () => {
      request.current?.abort()
      document.removeEventListener('fullscreenchange', sync)
    }
  }, [])

  function clearConsole() {
    setResult(null)
    setCopyLabel('Copy')
    setSaveStatus('')
  }

  async function runCode() {
    if (running || request.current || !code.trim()) return
    const controller = new AbortController()
    request.current = controller
    setRunning(true)
    setResult(null)
    try {
      const res = await fetch('/api/coding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language: lang, stdin, sendToWandbox: true }),
        signal: controller.signal,
      })
      const data = await res.json()
      if (!res.ok || typeof data.output !== 'string') {
        throw new Error(data.error?.message || 'The compiler is unavailable. Please try again.')
      }
      setResult(data)
    } catch (error) {
      setResult({ exitCode: -1, output: controller.signal.aborted ? 'Request cancelled.' :
        error instanceof Error ? error.message : 'Could not reach the compiler.' })
    } finally {
      setRunning(false)
      request.current = null
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setCopyLabel('Copied')
    } catch {
      setCopyLabel('Select and copy manually')
    }
  }

  return (
    <div className="code-workshop" data-expanded={showExamples}>
      <nav aria-label="Code examples">
        <button className="example-menu" aria-expanded={showExamples} onClick={() => setShowExamples(!showExamples)}>
          <BookOpen size={17}/> {showExamples ? 'Hide examples' : 'Choose an example'} <ChevronDown size={18}/>
        </button>
        <div className="example-list">
          {['Starter program', ...EXAMPLES.map(item => item.name)].map((name, i) => (
            <button key={name} disabled={running} aria-pressed={exercise === i-1} onClick={() => {
              setExercise(i-1)
              setShowExamples(false)
              clearConsole()
            }}>
              <span>{String(i).padStart(2, '0')}</span>{name}
            </button>
          ))}
        </div>
      </nav>
      <div className="code-bench" ref={editor}>
        <div className="code-switch" role="group" aria-label="Programming language">
          {LANGUAGES.map(item => (
            <button key={item.key} aria-pressed={item.key===lang} disabled={running} onClick={() => {
              setLang(item.key)
              clearConsole()
            }}>{item.label}</button>
          ))}
        </div>
        <div className="code-goal" key={`goal/${key}`}>
          <p className="editor-kicker">{current ? 'Exercise ' + String(exercise + 1).padStart(2, '0') + ' / ' + current.difficulty : 'Starter / ' + languageName}</p>
          <h2>{current?.name ?? 'Hello, Lernio!'}</h2>
          {lang === "java" && <p>Use class Main without the public modifier. Wandbox names the file prog.java.</p>}
          <p>{current?.description ?? 'Change the greeting, then run your program to see what prints.'}</p>
          {current?.topic && <p className="editor-topic">{current.topic}</p>}
          {current?.expected && <details className="editor-expected"><summary>Expected output</summary><pre>{current.expected}</pre></details>}
        </div>
        <div className="code-bar">
          <button onClick={() => setShowStdin(!showStdin)} aria-expanded={showStdin}><Terminal size={16}/>Input</button>
          <button onClick={copyCode}><Copy size={15}/>{copyLabel}</button>
          <button disabled={running || (code===starter && !stdin)} onClick={() => {
            if (!confirm('Replace this draft and input with the starter example?')) return
            saveCode(starter)
            setInputs({...inputs,[key]:''})
            clearConsole()
          }}><RotateCcw size={15}/>Reset</button>
          <button className="code-expand" aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} onClick={async () => {
            try {
              if (fullscreen) await document.exitFullscreen()
              else await editor.current?.requestFullscreen()
            } catch { setResult({exitCode:-1,output:'Fullscreen is unavailable in this browser.'}) }
          }}>{fullscreen ? <Minimize2 size={17}/> : <Maximize2 size={17}/>}</button>
        </div>
        <div className="code-editor" key={`editor/${key}`}>
          <div className="code-gutter" aria-hidden="true" ref={gutter}>{Array.from({ length: lineCount }, (_, i) => <div key={i}>{i + 1}</div>)}</div>
          <div className="code-editor-body">
            <pre aria-hidden="true" className="code-highlight" ref={highlight}>
              {tokens.map((token, i) => <span key={i} data-token={token.kind}>{token.value}</span>)}{'\n'}
            </pre>
            <textarea aria-label={languageName + ' source code'} wrap="off" spellCheck={false} autoCapitalize="off" autoCorrect="off"
              className="code-source" readOnly={running} value={code} maxLength={64000}
              onScroll={event => {
                const { scrollTop, scrollLeft } = event.currentTarget
                if (gutter.current) gutter.current.scrollTop = scrollTop
                if (highlight.current) { highlight.current.scrollTop = scrollTop; highlight.current.scrollLeft = scrollLeft }
              }}
              onKeyDown={event => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  event.preventDefault()
                  void runCode()
                }
              }} onChange={event => {
                clearConsole()
                saveCode(event.target.value)
              }} />
          </div>
        </div>
        <div className="code-editor-meta"><span>{lineCount} {lineCount === 1 ? 'line' : 'lines'} · {languageName}</span><span role="status">{saveStatus}</span><kbd>Ctrl / ⌘ + Enter</kbd></div>
        {showStdin && <textarea aria-label="Program input" className="code-stdin" placeholder="Standard input, one value per line"
          readOnly={running} value={stdin} rows={3} maxLength={8000}
          onChange={event => { setInputs({...inputs,[key]:event.target.value}); setResult(null) }} />}
        <div className="code-send">
          <p>Run sends code and input to Wandbox. Leave out private data.{stdin && !showStdin && ' Saved input is included.'}</p>
          {running ? <button onClick={() => request.current?.abort()}>Cancel request</button> :
            <button disabled={!code.trim()} onClick={runCode}><Play size={16}/>Run code</button>}
        </div>
        <section className="code-console" aria-live="polite" aria-label="Program output">
          <header>
            <Mascot mascot="coda" size={30} decorative fallback={<Terminal size={16} aria-hidden="true"/>}
              state={running ? 'thinking' : !result ? 'idle' : result.exitCode === 0 ? (current?.expected && !outputMatches(result.output, current.expected) ? 'hinting' : 'correct') : result.exitCode < 0 ? 'rest' : 'try-again'}/>
            Output
            {running && <span>Running…</span>}
            {result && <span data-success={result.exitCode===0}>{result.exitCode < 0 ? 'Request stopped' : 'Exit '+result.exitCode}</span>}
          </header>
          {result && <pre>{result.output || 'The program did not write any output.'}</pre>}
          {result?.exitCode === 0 && current?.expected !== undefined && <p className="code-check">
            {outputMatches(result.output, current.expected) ? 'Output matches the example.' : 'Output differs from the example. Compare it with the expected output above.'}
          </p>}
        </section>
      </div>
    </div>
  )
}
