# Feature A: Quiz Translation
Using the (libretranlate)[https://libretranslate.com/] API, translate a quiz questions and answers from any language to another. It creates new quiz under a different name with all the questions and answers translated.

The admin quiz edit panel will have a new button called "translate", which will prompt the user with dropdown where they select the target langauge. A new quiz is created with a new name indicating it was translated to the language

It would be useful to be able to translate quizzes for people who speak other languages. creating a duplicate quiz is better than live translation as the translation may be inaccurate.

# Feature B: Quiz Publishing and Sharing

Admins can both publish quizzes and browse quizzes publish by other admins. Another admin's quiz can be saved and edited locally. This lets users share their quizzes

An admin with a non-empty quiz can go to the quiz edit panel and select publish.

Then, a different admin will go to a new section called "browse", where the first admin's quiz will be listed. They can see the contents of the quiz (questions, answers). They can choose to download it, where a copy of the quiz will be made under that user.

At any time, an admin can unpublish their quiz, where it will no longer be viewable on the marketplace or downloadable

## Contributor(s):
* [z5728981] Axel Anderson
Everyone listed in this section must have worked on the feature substantially

## Video URL:
https://unsw.sharepoint.com/:v:/s/COMP153125T3F13A-DUCK/EYRQCG1gjdNKsANFXzwjAtsBREYLjaIPuFxJ1Ne6bTS4zg?e=i1ueni&nav=eyJyZWZlcnJhbEluZm8iOnsicmVmZXJyYWxBcHAiOiJTdHJlYW1XZWJBcHAiLCJyZWZlcnJhbFZpZXciOiJTaGFyZURpYWxvZy1MaW5rIiwicmVmZXJyYWxBcHBQbGF0Zm9ybSI6IldlYiIsInJlZmVycmFsTW9kZSI6InZpZXcifX0%3D

Please ensure this video has "Anyone with the link" access settings

## Link to branch containing the code/documentation:

https://nw-syd-gitlab.cseunsw.tech/COMP1531/25t3/groups/F13A_DUCK/project-backend/-/tree/axel/it3/bonusTranslateFeature