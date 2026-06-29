---
title: Векторы
section: linear-algebra
lesson: 1
difficulty: beginner
estimated_time: 25
prerequisites: [linear-algebra/trigonometry-for-vectors]
tags: [vector, dot-product, norm, cosine-similarity]
---

# Векторы

## Теория

**Вектор** $\mathbf{v} \in \mathbb{R}^n$ — упорядоченный набор из $n$ чисел:

$$\mathbf{v} = \begin{pmatrix} v_1 \\ v_2 \\ \vdots \\ v_n \end{pmatrix}$$

Основные операции:

**Сложение:** $\mathbf{a} + \mathbf{b} = (a_1 + b_1,\ a_2 + b_2,\ \ldots)$

**Скалярное умножение:** $c\mathbf{v} = (cv_1,\ cv_2,\ \ldots)$

**Норма (длина):** $\|\mathbf{v}\| = \sqrt{\sum_{i=1}^{n} v_i^2}$

**Скалярное произведение:**

$$\mathbf{a} \cdot \mathbf{b} = \sum_{i=1}^{n} a_i b_i = \|\mathbf{a}\| \cdot \|\mathbf{b}\| \cdot \cos\theta$$

---

## Интуиция

<Insight>

Вектор — это стрелка в пространстве. В ML каждый объект датасета — это вектор признаков. Пользователь описывается вектором `[возраст, доход, количество покупок]`.

**Скалярное произведение** — это мера того, насколько два вектора «смотрят в одну сторону»:
- Если $\mathbf{a} \cdot \mathbf{b} > 0$ — угол между ними острый (похожи)
- Если $\mathbf{a} \cdot \mathbf{b} = 0$ — перпендикулярны (не связаны)
- Если $\mathbf{a} \cdot \mathbf{b} < 0$ — угол тупой (противоположны)

Именно поэтому косинусное сходство используется в рекомендательных системах и NLP.

</Insight>

---

## Разбор примера

Пусть $\mathbf{a} = (1, 2, 3)$ и $\mathbf{b} = (4, 5, 6)$.

**Скалярное произведение:**

$$\mathbf{a} \cdot \mathbf{b} = 1 \cdot 4 + 2 \cdot 5 + 3 \cdot 6 = 4 + 10 + 18 = 32$$

**Косинусное сходство** — нормированная версия скалярного произведения:

$$\cos\theta = \frac{\mathbf{a} \cdot \mathbf{b}}{\|\mathbf{a}\| \cdot \|\mathbf{b}\|}$$

```python
import numpy as np

a = np.array([1, 2, 3])
b = np.array([4, 5, 6])

dot = np.dot(a, b)                          # 32
norm_a = np.linalg.norm(a)                  # 3.742
norm_b = np.linalg.norm(b)                  # 8.775
cosine_sim = dot / (norm_a * norm_b)        # 0.974
```

Косинусное сходство 0.974 — векторы очень похожи по направлению.

---

## Интерактив

График функции $f(x) = \sin(x)$ — периодическая волна, которую можно представить как «шаблонный вектор» в задачах анализа временных рядов:

<FunctionPlot fn="sin(x)" xRange="[-6.28, 6.28]" label="f(x) = sin(x)" />

Попробуй представить два временных ряда как два вектора. Их скалярное произведение покажет, насколько они похожи.

---

## Задания

<Quiz lessonId="linear-algebra/vectors" />

---

## Что дальше

- [← Основы тригонометрии](./00-trigonometry-for-vectors)
- [Матрицы →](./02-matrices) _(скоро)_
